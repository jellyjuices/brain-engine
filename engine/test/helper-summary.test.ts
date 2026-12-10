import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { good, MODEL } from "./helper-fake.ts";
import { keepItems } from "../src/helper/keep.ts";
import { openGroups } from "../src/helper/groups.ts";
import { findJob, listJobs } from "../src/helper/store.ts";
import { readLog } from "../src/core/log.ts";
import { today } from "../src/core/notes.ts";
import { setLensPrivacy } from "../src/intake/lenses.ts";
import { redact } from "../src/intake/lens-answers.ts";
import { issueAgentToken } from "../src/interface/server-agent.ts";
import { ALEX, askAbout, dayless, EMPTY, helperApi, LINE, lineWith, QUESTION, RAW, read, runJobs, saveAnswer, SHED, SUMMARY, userPrompt } from "./groups-helpers.ts";

const LENS = "me/now.md";
const OTHER = "What does a busy week look like?";
const BY = `by ${MODEL}`;
const rawFile = () => `sources/intake/${today()}.md`;

test("with the helper on, each intake save queues one summary job for its answer", async (t) => {
  const { api } = await helperApi(t);
  askAbout(api.root, "now", "full");
  askAbout(api.root, "now", "full", OTHER);
  const first = await saveAnswer(api);
  const second = await saveAnswer(api, OTHER, "Work is busy.");
  const jobs = listJobs(api.root);
  assert.deepEqual(
    [[first.data.job, second.data.job].sort(), jobs.map((j) => [j.kind, j.note, j.state]), new Set(jobs.map((j) => j.answer)).size],
    [jobs.map((j) => j.id).sort(), [["intake_summary", LENS, "waiting"], ["intake_summary", LENS, "waiting"]], 2],
  );
});

test("a summary stores to-dos, facts, notes and goal ideas with their subjects, and writes nothing", async (t) => {
  const { api, fake } = await helperApi(t);
  askAbout(api.root, "now", "full");
  await saveAnswer(api);
  const [shed, entries] = [read(api.root, SHED), readLog(api.root).length];
  fake.replies.push(good(SUMMARY));
  await runJobs(api.root);
  const [job] = listJobs(api.root);
  assert.deepEqual(
    [job.state, job.items?.map((i) => [i.kind, i.into, i.subject]), read(api.root, SHED), readLog(api.root).length],
    ["done", [["todo", SHED, "Garden shed"], ["fact", ALEX, "Alex Sample"], ["note", SHED, "Garden shed"], ["goal_idea", undefined, undefined]], shed, entries],
  );
});

test("a full lens sends the question and the raw answer to the model", async (t) => {
  const { api, fake } = await helperApi(t);
  askAbout(api.root, "now", "full");
  await saveAnswer(api);
  fake.replies.push(good(EMPTY));
  await runJobs(api.root);
  assert.equal(userPrompt(fake).split("\n\n<subjects>")[0], `<question>\n${QUESTION}\n</question>\n\n<answer>\n${RAW}\n</answer>`);
});

const HEADLINE = [
  { name: "an answer saved on a headline lens", saved: "headline" as const },
  { name: "a full answer whose lens is set to headline later", saved: "full" as const },
];

for (const c of HEADLINE) {
  test(`${c.name} sends only the line to the model`, async (t) => {
    const { api, fake } = await helperApi(t);
    askAbout(api.root, "now", c.saved);
    await saveAnswer(api);
    setLensPrivacy(api.root, "now", "headline");
    fake.replies.push(good(EMPTY));
    await runJobs(api.root);
    const user = userPrompt(fake);
    assert.deepEqual([user.split("\n\n<subjects>")[0], user.includes("cedar")], [`<answer>\n${LINE}\n</answer>`, false]);
  });
}

test("a full answer whose line shares no words with the start of its raw talk sends only the line", async (t) => {
  const { api, fake } = await helperApi(t);
  askAbout(api.root, "now", "full");
  await saveAnswer(api, QUESTION, "Busy weeks lately.");
  fake.replies.push(good(EMPTY));
  await runJobs(api.root);
  assert.equal(userPrompt(fake).split("\n\n<subjects>")[0], "<answer>\nBusy weeks lately.\n</answer>");
});

test("an item aimed at the profile lens or off the subject list is left out and counted", async (t) => {
  const { api, fake } = await helperApi(t);
  askAbout(api.root, "now", "full");
  await saveAnswer(api);
  const aimed = { ...EMPTY, todos: [{ ...SUMMARY.todos[0], into: "me/profile.md" }], facts: [{ ...SUMMARY.facts[0], into: "people/jordan-sample.md" }] };
  fake.replies.push(good(aimed));
  await runJobs(api.root);
  const [job] = listJobs(api.root);
  assert.deepEqual([job.result?.counts.off_list, job.items], [2, []]);
});

test("kept summary items are filed with the model and no link to me/, and me/ and the raw talk stay as they were", async (t) => {
  const { api, fake } = await helperApi(t);
  askAbout(api.root, "now", "full");
  await saveAnswer(api);
  fake.replies.push(good(SUMMARY));
  await runJobs(api.root);
  const [lens, raw] = [read(api.root, LENS), read(api.root, rawFile())];
  const [job] = listJobs(api.root);
  const kept = keepItems(api.root, job, job.items!.map((i) => i.id));
  const changed = readLog(api.root, 1)[0].undo?.map((s) => s.path).sort();
  assert.deepEqual(
    [lineWith(api.root, SHED, "lumber on Friday · someday"), dayless(lineWith(api.root, SHED, "calm")), dayless(lineWith(api.root, ALEX, "permit")), kept.goal_ideas, read(api.root, LENS) === lens, read(api.root, rawFile()) === raw, changed],
    [`- [ ] Order lumber on Friday · someday · ${BY}`, `- DAY · feeling · I feel calm when I work on the shed · about working on it · ${BY}`, `- DAY · Alex has the permit forms · ${BY}`, ["Build a cabin"], true, true, [ALEX, SHED]],
  );
});

test("a summary that sets care stays open and shows care on its group", async (t) => {
  const { api, fake } = await helperApi(t);
  askAbout(api.root, "now", "full");
  await saveAnswer(api);
  fake.replies.push(good({ ...EMPTY, care: true }));
  await runJobs(api.root);
  const [group] = openGroups(api.root);
  assert.deepEqual([group.state, group.care, group.items], ["ready", true, []]);
});

test("an agent's intake save queues no summary job", async (t) => {
  const { api } = await helperApi(t);
  askAbout(api.root, "now", "full");
  const saved = await saveAnswer(api, QUESTION, LINE, issueAgentToken(api.agentFile));
  assert.deepEqual([saved.status, saved.data.job, listJobs(api.root).length], [200, undefined, 0]);
});

test("with the helper off, an intake save queues nothing", async (t) => {
  const { api } = await helperApi(t, false);
  askAbout(api.root, "now", "full");
  const saved = await saveAnswer(api);
  assert.deepEqual([saved.status, saved.data.job, existsSync(join(api.root, ".brain", "jobs"))], [200, undefined, false]);
});

test("an answer taken back before its job runs fails as gone and reaches no model", async (t) => {
  const { api, fake } = await helperApi(t);
  askAbout(api.root, "now", "full");
  const saved = await saveAnswer(api);
  redact(api.root, "build.");
  await runJobs(api.root);
  const job = findJob(api.root, saved.data.job);
  assert.deepEqual([job?.state, job?.reason, fake.seen.filter((s) => s.path === "/v1/chat/completions").length], ["failed", "The answer is gone.", 0]);
});

test("taking words back also clears matching items from a group", async (t) => {
  const { api, fake } = await helperApi(t);
  askAbout(api.root, "now", "full");
  await saveAnswer(api);
  fake.replies.push(good(SUMMARY));
  await runJobs(api.root);
  const taken = redact(api.root, "cabin");
  assert.deepEqual([taken.groupItems, listJobs(api.root)[0].items?.map((i) => i.kind)], [1, ["todo", "fact", "note"]]);
});

test("taking back the words of every item closes the group", async (t) => {
  const { api, fake } = await helperApi(t);
  askAbout(api.root, "now", "full");
  await saveAnswer(api);
  fake.replies.push(good({ ...EMPTY, goal_ideas: SUMMARY.goal_ideas }));
  await runJobs(api.root);
  redact(api.root, "cabin");
  assert.deepEqual(openGroups(api.root), []);
});
