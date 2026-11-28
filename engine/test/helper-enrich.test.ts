import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { cut, fakeHelper, good, helperOn, MODEL } from "./helper-fake.ts";
import { idleJobs, startJobs } from "../src/helper/worker.ts";
import { keepItems } from "../src/helper/keep.ts";
import { openGroups } from "../src/helper/groups.ts";
import { findJob, listJobs } from "../src/helper/store.ts";
import { readNote } from "../src/core/files.ts";
import { readLog, undoLast } from "../src/core/log.ts";
import { apiBrain } from "./api-helpers.ts";

const FILE = "resources/shed-plan.md";
const SHED = "projects/garden-shed.md";
const ALEX = "people/alex-sample.md";
const BODY = "Notes for the garden shed.\nBuy cedar boards before Friday.\nAlex Sample has the permit forms.\nThe roof should be green.\n";
const BY = `by ${MODEL}`;

const forms = { into: ALEX, text: "Has the permit forms", from: "Alex Sample has the permit forms" };
const invented = { into: SHED, text: "Costs 900 dollars", from: "The shed costs 900 dollars" };
const elsewhere = { into: "people/jo-nobody.md", text: "Likes cedar", from: "Buy cedar boards before Friday" };

function seed(): string {
  const root = apiBrain();
  writeFileSync(join(root, FILE), `---\ntype: Note\ntitle: Shed plan\ndescription: A file.\nasks: [enrich]\n---\n\n${BODY}`);
  mkdirSync(join(root, "me"), { recursive: true });
  return root;
}

async function run(t: { after: (fn: () => void) => void }, replies: unknown[], root = seed()) {
  const fake = await fakeHelper();
  t.after(fake.close);
  helperOn(fake.url);
  fake.replies.push(...replies);
  startJobs(root);
  await idleJobs(root);
  return { root, fake, job: listJobs(root)[0] };
}

const read = (root: string, path: string) => readFileSync(join(root, path), "utf8");
const lineWith = (root: string, path: string, words: string) => read(root, path).split("\n").find((l) => l.includes(words))?.replace(/^- \d{4}-\d{2}-\d{2}/, "- DAY");
const asks = (root: string) => readNote(root, FILE).meta.asks;
const allIds = (job: { items?: { id: string }[] }) => (job.items ?? []).map((i) => i.id);

test("an enrich stores its facts on the job and writes nothing into notes", async (t) => {
  const { root, job } = await run(t, [good({ facts: [forms] })]);
  assert.deepEqual(
    [job.state, job.items?.map((i) => [i.kind, i.into, i.subject]), lineWith(root, ALEX, "permit forms"), asks(root), readLog(root).length],
    ["done", [["fact", ALEX, "Alex Sample"]], undefined, ["enrich"], 0],
  );
});

test("an enrich shows as a ready group on the file", async (t) => {
  const { root, job } = await run(t, [good({ facts: [forms] })]);
  const [group] = openGroups(root);
  assert.deepEqual([group?.id, group?.kind, group?.state, group?.source.note], [job.id, "enrich", "ready", FILE]);
});

test("keeping an enrich fact files it with a link back and the model, and takes the ask off", async (t) => {
  const { root, job } = await run(t, [good({ facts: [forms] })]);
  keepItems(root, job, allIds(job));
  assert.deepEqual(
    [lineWith(root, ALEX, "permit forms"), asks(root), !!findJob(root, job.id)?.closed],
    [`- DAY · Has the permit forms · ${BY} · from [Shed plan](../resources/shed-plan.md)`, undefined, true],
  );
});

test("keeping none of an enrich closes the group and only takes the ask off", async (t) => {
  const { root, job } = await run(t, [good({ facts: [forms] })]);
  const kept = keepItems(root, job, []);
  assert.deepEqual([kept.kept, lineWith(root, ALEX, "permit forms"), asks(root), readLog(root, 1)[0].undo?.map((s) => s.path)], [0, undefined, undefined, [FILE]]);
});

test("an enrich that finds nothing closes at once and takes the ask off", async (t) => {
  const { root, job } = await run(t, [good({ facts: [] })]);
  assert.deepEqual([job.state, !!job.closed, asks(root), openGroups(root).length], ["done", true, undefined, 0]);
});

test("one undo takes back a kept enrich and the group is ready again", async (t) => {
  const { root, job } = await run(t, [good({ facts: [forms] })]);
  const kept = keepItems(root, job, allIds(job));
  undoLast(root, kept.undo_id);
  assert.deepEqual([lineWith(root, ALEX, "permit forms"), asks(root), openGroups(root).map((g) => g.state)], [undefined, ["enrich"], ["ready"]]);
});

test("a second keep of the same enrich is refused", async (t) => {
  const { root, job } = await run(t, [good({ facts: [forms] })]);
  keepItems(root, job, allIds(job));
  assert.throws(() => keepItems(root, job, allIds(job)), { message: "This group is done already." });
});

test("an enrich leaves out a fact with no quote in the file and a fact for a note it was not shown", async (t) => {
  const { job } = await run(t, [good({ facts: [forms, invented, elsewhere] })]);
  assert.deepEqual([job.items?.length, job.result?.counts, job.items?.map((i) => i.into)], [1, { facts: 1, known: 0, no_quote: 1, off_list: 1 }, [ALEX]]);
});

test("a kept enrich line leaves the owner's note without a note-level generated mark", async (t) => {
  const { root, job } = await run(t, [good({ facts: [forms] })]);
  keepItems(root, job, allIds(job));
  assert.equal(readNote(root, ALEX).meta.generated, undefined);
});

test("enrich sends only the notes the file names, and no private note", async (t) => {
  const { fake } = await run(t, [good({ facts: [] })]);
  const user: string = fake.seen.find((s) => s.path === "/v1/chat/completions")!.body.messages[1].content;
  const shown = [...user.matchAll(/<note path="([^"]+)"/g)].map((m) => m[1]).sort();
  assert.deepEqual([shown, user.includes("me/")], [[ALEX, SHED], false]);
});

test("an enrich fact the note already says is not offered again", async (t) => {
  const root = seed();
  writeFileSync(join(root, ALEX), `${read(root, ALEX)}\n# Notes\n\n- 2026-11-01 · Has the permit forms\n`);
  const { job } = await run(t, [good({ facts: [forms] })], root);
  assert.deepEqual([job.items?.length, job.result?.counts.known], [0, 1]);
});

test("an enrich cut twice fails in owner words and the ask stays", async (t) => {
  const { root, job } = await run(t, [cut("{"), cut("{")]);
  assert.deepEqual([job.state, job.reason, asks(root)], ["failed", "The helper's answer could not be read.", ["enrich"]]);
});
