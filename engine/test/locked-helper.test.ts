import { beforeEach, test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { apiBrain, apiFor, type Api } from "./api-helpers.ts";
import { TEST_CONFIG } from "./fixture.ts";
import { type FakeHelper, fakeHelper, good, helperOn, HOLD } from "./helper-fake.ts";
import { fakeEmbedder, t9Brain } from "./t9-brain.ts";
import { embedPending, MODEL } from "../src/core/embed.ts";
import { updateIndex, useEmbedder } from "../src/core/search.ts";
import { answersOf } from "../src/helper/answers.ts";
import { listJobs, queueJob, saveJob } from "../src/helper/store.ts";
import { idleJobs, startJobs } from "../src/helper/worker.ts";
import type { JobKind } from "../src/interface/api-types-jobs.ts";

const PRIVACY = join(TEST_CONFIG, "privacy.json");
const SHED = "projects/garden-shed.md";
const LOCKED = "resources/n1.md";
const LINK = `[Syrup plan](../${LOCKED})`;
const SECRET = /syrup|maple|buckets/i;

const LOCKED_TEXT = "---\ntype: Note\ntitle: Syrup plan\ndescription: A file.\nasks: [split, intake, enrich]\n---\n\nTap the maple in March.\n\n# Notes\n\n- 2026-11-01 · Buy buckets for the [Garden shed](../projects/garden-shed.md)\n";
const JOURNAL = "journal/n4.md";
const JOURNAL_TEXT = "---\ntype: Journal\ntitle: Syrup day\ndescription: A day.\ndate: 2026-11-04T09:00\nsorted: false\n---\n\nI tapped the maple.\n";
const LENS_TEXT = "---\ntype: Lens\ntitle: Now\nprivacy: full\n---\n\n# Open threads\n\n# Intake log\n\n## 2026-11-01\n\n- The maple fills my week\n";

beforeEach(() => rmSync(PRIVACY, { force: true }));

const lock = (words: string[]) => writeFileSync(PRIVACY, JSON.stringify({ ai: true, words }));
const prompts = (fake: FakeHelper) => fake.seen.filter((s) => s.path.endsWith("/chat/completions")).map((s) => JSON.stringify(s.body.messages));
const states = (root: string) => listJobs(root).map((job) => `${job.kind} ${job.state} ${job.tries}`).sort();

async function helper(t: TestContext): Promise<FakeHelper> {
  const fake = await fakeHelper();
  t.after(fake.close);
  helperOn(fake.url);
  return fake;
}

function lockedBrain(): string {
  const root = apiBrain();
  mkdirSync(join(root, "me"), { recursive: true });
  writeFileSync(join(root, LOCKED), LOCKED_TEXT);
  writeFileSync(join(root, JOURNAL), JOURNAL_TEXT);
  writeFileSync(join(root, "me/now.md"), LENS_TEXT);
  return root;
}

test("each kind of job on a locked note waits, the helper reads nothing, and the journal stays in Inbox with no group", async (t) => {
  const fake = await helper(t);
  const root = lockedBrain();
  lock(["maple"]);
  const url = "https://www.figma.com/design/AbC123xyz/Syrup";
  queueJob(root, "me/now.md", "intake_summary", answersOf(root, "now")[0].id);
  saveJob(root, { ...queueJob(root, LOCKED, "pull"), url, line: `See [Syrup](${url})` });
  startJobs(root);
  await idleJobs(root);
  assert.deepEqual([prompts(fake), states(root)], [[], ["enrich waiting 0", "intake_summary waiting 0", "pull waiting 0", "questions waiting 0", "split waiting 0", "split waiting 0"]]);
  const { items } = (await (await apiFor(t, root)).call("GET", "/api/unsorted")).data;
  assert.deepEqual(items.map((item: { path: string; group?: object }) => [item.path, item.group]), [[JOURNAL, undefined]]);
});

test("a word that comes stops the job that runs, and the job runs when the word goes", async (t) => {
  const fake = await helper(t);
  const root = lockedBrain();
  rmSync(join(root, LOCKED));
  fake.replies.push(HOLD);
  const api = await apiFor(t, root);
  startJobs(root);
  await fake.held;
  await api.call("PUT", "/api/privacy", { words: ["maple"] });
  await idleJobs(root);
  assert.deepEqual([states(root), prompts(fake).length], [["split waiting 0"], 1]);
  fake.replies.push(good({ care: false, items: [] }));
  await api.call("PUT", "/api/privacy", { words: [] });
  await idleJobs(root);
  assert.deepEqual([states(root), prompts(fake).length], [["split done 1"], 2]);
});

test("a job on an open note shows the model no locked title, line or subject, and keeps the link in the note", async (t) => {
  const fake = await helper(t);
  const root = lockedBrain();
  lock(["maple"]);
  const open = "resources/logs.md";
  writeFileSync(join(root, open), `---\ntype: Note\ntitle: Log list\ndescription: A file.\nasks: [intake, enrich, split]\n---\n\nThe Garden shed logs are in ${LINK}.\n`);
  writeFileSync(join(root, "topics/n7.md"), "---\ntype: Topic\ntitle: Syrup\ndescription: A topic.\n---\n\nMaple.\n");
  const question = { question: "What will the logs hold?", lens: "future", from: "The Garden shed logs are in" };
  fake.replies.push(...Array.from({ length: 3 }, () => good({ care: false, items: [], facts: [], questions: [question] })));
  startJobs(root);
  await idleJobs(root);
  assert.equal(prompts(fake).length >= 3, true);
  assert.deepEqual(prompts(fake).filter((prompt) => SECRET.test(prompt)), []);
  assert.ok(readFileSync(join(root, open), "utf8").includes(`logs are in ${LINK}.`));
});

async function answered(api: Api, path: string, body: object): Promise<object> {
  const started = await api.call("POST", path, body);
  assert.equal(started.status, 200);
  const read = async () => (await api.call("GET", `/api/ask/answer?id=${started.data.id}`)).data;
  let state = await read();
  while (state.state === "working") state = await read();
  return state;
}

test("an answer to a question and to how a subject changed reads the open lines only", async (t) => {
  const fake = await helper(t);
  const root = lockedBrain();
  writeFileSync(join(root, SHED), `---\ntype: Project\ntitle: Garden shed\ndescription: Build a small shed.\n---\n\n# Notes\n\n- 2026-11-02 · Cedar is in, see ${LINK}\n`);
  lock(["maple"]);
  const api = await apiFor(t, root);
  fake.replies.push(good({ answer: "Cedar is in.", cites: [`${SHED}:9`] }), good({ answer: "Cedar came.", cites: [`${SHED}:9`] }));
  const asked = await answered(api, "/api/ask/answer", { question: "What is in?", lines: [{ path: LOCKED, line: 8 }, { path: SHED, line: 9 }] });
  const changed = await answered(api, "/api/changes/answer", { path: SHED });
  const none = await answered(api, "/api/ask/answer", { question: "What is in?", lines: [{ path: LOCKED, line: 8 }] });
  assert.deepEqual([asked, changed, none], [{ state: "done", answer: "Cedar is in.", cites: [`${SHED}:9`] }, { state: "done", answer: "Cedar came.", cites: [`${SHED}:9`] }, { state: "done", answer: "", cites: [] }]);
  assert.deepEqual([prompts(fake).length, prompts(fake).filter((prompt) => SECRET.test(prompt))], [2, []]);
  const digest = await api.call("GET", "/api/ask?q=maple%20in%20March");
  assert.match(JSON.stringify(digest.data.lines), /Tap the maple/);
});

test("a note loses its vectors when it locks, and gets them again when it opens", async (t) => {
  t.after(() => useEmbedder(undefined));
  const texts: string[] = [];
  const embedder = { model: MODEL, embed: (list: string[], kind: "query" | "document") => (texts.push(...list), fakeEmbedder.embed(list, kind)) };
  useEmbedder(embedder);
  const root = t9Brain();
  writeFileSync(join(root, LOCKED), LOCKED_TEXT);
  const api = await apiFor(t, root);
  const made = async () => (updateIndex(root), embedPending(root, embedder));
  const vectors = async (since = "") => (await api.call("GET", `/api/notes${since && `?since=${encodeURIComponent(since)}`}`)).data;
  const all = await made();
  const first = await vectors();
  await api.call("PUT", "/api/privacy", { words: ["maple"] });
  texts.length = 0;
  const again = await made();
  const shut = await vectors();
  const lost = all - shut.vectors.length;
  assert.deepEqual([first.vectors.length, again, lost > 0, texts], [all, 0, true, []]);
  await api.call("PUT", "/api/privacy", { words: [] });
  assert.equal(await made(), lost);
  assert.equal((await vectors(shut.now)).vectors.length, lost);
});
