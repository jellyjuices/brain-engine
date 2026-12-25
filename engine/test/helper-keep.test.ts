import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { good, helperOff } from "./helper-fake.ts";
import { readNote } from "../src/core/files.ts";
import { findJob } from "../src/helper/store.ts";
import { today } from "../src/core/notes.ts";
import type { Api } from "./api-helpers.ts";
import { ALEX, askAbout, helperApi, lineWith, runJobs, saveAnswer, SHED, SUMMARY } from "./groups-helpers.ts";

const ENTRY = "Bought cedar boards for the garden shed today. Alex Sample dropped off the permit forms.";
const BITS = [
  { kind: "fact", text: "Cedar boards bought", into: SHED, check: false, from: "Bought cedar boards for the garden shed today." },
  { kind: "todo", text: "Thank Alex for the forms", into: ALEX, check: true, from: "Alex Sample dropped off the permit forms." },
];
const CLUB = "groups/cedar-club.md";

interface Item {
  id: string;
  kind: string;
}

async function readyJournal(t: { after: (fn: () => void) => void }) {
  const setup = await helperApi(t);
  const saved = await setup.api.call("POST", "/api/journal", { date: "2026-11-23", text: ENTRY, created_at: "2026-11-23T08:15:00" });
  setup.fake.replies.push(good({ care: false, items: BITS }));
  await runJobs(setup.api.root);
  const group = (await setup.api.call("GET", "/api/groups")).data.groups[0] as { id: string; items: Item[] };
  return { ...setup, path: saved.data.path as string, group };
}

const idOf = (items: Item[], kind: string) => items.find((i) => i.kind === kind)!.id;
const keep = (api: Api, body: unknown) => api.call("POST", "/api/groups/keep", body);

const unsortedKinds = async (api: Api) => (await api.call("GET", "/api/unsorted")).data.items.map((r: { kind: string; group?: { state: string } }) => [r.kind, r.group?.state]);

test("keep into a new subject makes the subject and files the item in one change, and one undo takes both back", async (t) => {
  const { api, group, path } = await readyJournal(t);
  const todo = idOf(group.items, "todo");
  const kept = await keep(api, { id: group.id, keep: [todo], new: { [todo]: { type: "Group", name: "Cedar Club" } } });
  assert.deepEqual([kept.status, readNote(api.root, CLUB).meta.title, !!lineWith(api.root, CLUB, "Thank Alex"), lineWith(api.root, ALEX, "Thank Alex")], [200, "Cedar Club", true, undefined]);
  await api.call("POST", "/api/undo", { id: kept.data.undo_id });
  assert.deepEqual([existsSync(join(api.root, CLUB)), readNote(api.root, path).meta.sorted], [false, false]);
});

test("two items into the same new name share one new subject", async (t) => {
  const { api, group } = await readyJournal(t);
  const [fact, todo] = [idOf(group.items, "fact"), idOf(group.items, "todo")];
  const club = { type: "Group", name: "Cedar Club" };
  await keep(api, { id: group.id, keep: [fact, todo], new: { [fact]: club, [todo]: club } });
  assert.deepEqual([!!lineWith(api.root, CLUB, "Cedar boards bought"), !!lineWith(api.root, CLUB, "Thank Alex"), existsSync(join(api.root, "groups/cedar-club-2.md"))], [true, true, false]);
});

test("two new names that make one path become two subjects, each with its own name", async (t) => {
  const { api, group } = await readyJournal(t);
  const [fact, todo] = [idOf(group.items, "fact"), idOf(group.items, "todo")];
  await keep(api, { id: group.id, keep: [fact, todo], new: { [fact]: { type: "Group", name: "Cedar Club" }, [todo]: { type: "Group", name: "Cedar-Club" } } });
  const second = "groups/cedar-club-2.md";
  assert.deepEqual(
    [readNote(api.root, CLUB).meta.title, readNote(api.root, second).meta.title, !!lineWith(api.root, CLUB, "Cedar boards bought"), !!lineWith(api.root, second, "Thank Alex")],
    ["Cedar Club", "Cedar-Club", true, true],
  );
});

test("keep into a new name that a subject already has files into that subject and makes no note", async (t) => {
  const { api, group } = await readyJournal(t);
  const fact = idOf(group.items, "fact");
  await keep(api, { id: group.id, keep: [fact], new: { [fact]: { type: "Person", name: "ALEX SAMPLE" } } });
  assert.deepEqual([!!lineWith(api.root, ALEX, "Cedar boards bought"), existsSync(join(api.root, "people/alex-sample-2.md"))], [true, false]);
});

const REFUSED = [
  { body: (id: string) => ({ keep: [id], new: { [id]: { type: "Lens", name: "Cedar Club" } } }), status: 400, error: /"new\.\w+\.type" must be one of/ },
  { body: (id: string) => ({ keep: [id], new: { [id]: { type: "Group", name: "" } } }), status: 400, error: /^Missing "new\.\w+\.name"\.$/ },
  { body: (id: string) => ({ keep: [id], new: { [id]: { type: "Group", name: "   " } } }), status: 400, error: /^Missing "new\.\w+\.name"\.$/ },
  { body: (id: string) => ({ keep: [], new: { [id]: { type: "Group", name: "Cedar Club" } } }), status: 400, error: /^Item \w+ is not kept\.$/ },
  { body: (id: string) => ({ keep: [id], into: { [id]: SHED }, new: { [id]: { type: "Group", name: "Cedar Club" } } }), status: 400, error: /^Pass "into" or "new" for item \w+, not both\.$/ },
  { body: (id: string) => ({ keep: [], into: { [id]: SHED } }), status: 400, error: /^Item \w+ is not kept\.$/ },
  { body: (id: string) => ({ keep: [id], into: { [id]: "me/now.md" } }), status: 400, error: /^A helper never files into me\/now\.md\. Nothing was filed\.$/ },
  { body: (id: string) => ({ keep: [id], into: { [id]: "areas/../me/now.md" } }), status: 400, error: /^That path is not valid\.$/ },
  { body: (id: string) => ({ keep: [id], into: { [id]: "people/nobody-here.md" } }), status: 400, error: /^people\/nobody-here\.md is gone\. Nothing was filed\.$/ },
  { body: (id: string, source: string) => ({ keep: [id], into: { [id]: source } }), status: 400, error: /is not a subject\. Nothing was filed\.$/ },
  { body: (id: string) => ({ run: 0, keep: [id], new: { [id]: { type: "Group", name: "Cedar Club" } } }), status: 409, error: /Look again/ },
];

test("a bad new subject or a bad subject change is refused and files nothing", async (t) => {
  const { api, group, path } = await readyJournal(t);
  const todo = idOf(group.items, "todo");
  const replies = await Promise.all(REFUSED.map((c) => keep(api, { id: group.id, ...c.body(todo, path) })));
  assert.deepEqual(replies.map((r, at) => [r.status, REFUSED[at].error.test(r.data.error) || r.data.error]), REFUSED.map((c) => [c.status, true]));
  assert.deepEqual([existsSync(join(api.root, CLUB)), lineWith(api.root, ALEX, "Thank Alex"), readNote(api.root, path).meta.sorted], [false, undefined, false]);
});

test("a keep with a new subject on a group that is done is 409 and makes no subject", async (t) => {
  const { api, group } = await readyJournal(t);
  const todo = idOf(group.items, "todo");
  await keep(api, { id: group.id, keep: [] });
  const r = await keep(api, { id: group.id, keep: [todo], new: { [todo]: { type: "Group", name: "Cedar Club" } } });
  assert.deepEqual([r.status, existsSync(join(api.root, CLUB))], [409, false]);
});

test("keep moves an item to the subject the owner picked and clears its check mark", async (t) => {
  const { api, group } = await readyJournal(t);
  const todo = idOf(group.items, "todo");
  const kept = await keep(api, { id: group.id, keep: [todo], into: { [todo]: SHED } });
  assert.deepEqual([kept.status, lineWith(api.root, SHED, "Thank Alex")?.includes("check"), !!lineWith(api.root, SHED, "Thank Alex"), lineWith(api.root, ALEX, "Thank Alex")], [200, false, true, undefined]);
});

test("keeping none marks the journal entry sorted, its words unchanged, and its row leaves Unsorted", async (t) => {
  const { api, group, path } = await readyJournal(t);
  const body = readNote(api.root, path).body;
  await keep(api, { id: group.id, keep: [] });
  assert.deepEqual([readNote(api.root, path).meta.sorted, readNote(api.root, path).body, await unsortedKinds(api)], [today(), body, []]);
});

test("a ready group stays listed, and its row stays in Unsorted, after the helper is turned off", async (t) => {
  const { api, group } = await readyJournal(t);
  helperOff();
  const groups = (await api.call("GET", "/api/groups")).data;
  assert.deepEqual([groups.helper, groups.groups.map((g: { id: string }) => g.id), await unsortedKinds(api)], ["off", [group.id], [["journal", "ready"]]]);
});

test("a ready answer row stays in Unsorted after the helper is turned off, and a waiting one does not show", async (t) => {
  const { api, fake } = await helperApi(t);
  askAbout(api.root, "now", "full");
  await saveAnswer(api);
  fake.replies.push(good(SUMMARY));
  await runJobs(api.root);
  await saveAnswer(api, "What does a busy week look like?", "Work is busy.");
  helperOff();
  assert.deepEqual(await unsortedKinds(api), [["answer", "ready"]]);
});

test("kept goal ideas stay on the job record as offers and come back from keep", async (t) => {
  const { api, fake } = await helperApi(t);
  askAbout(api.root, "now", "full");
  const saved = await saveAnswer(api);
  fake.replies.push(good(SUMMARY));
  await runJobs(api.root);
  const group = (await api.call("GET", "/api/groups")).data.groups[0];
  const kept = await keep(api, { id: group.id, keep: [idOf(group.items, "goal_idea")] });
  assert.deepEqual([kept.data.goal_ideas, findJob(api.root, saved.data.job)?.goal_ideas, kept.data.undo_id], [["Build a cabin"], ["Build a cabin"], undefined]);
});
