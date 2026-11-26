import { test } from "node:test";
import assert from "node:assert/strict";
import { good, helperOff } from "./helper-fake.ts";
import { findJob } from "../src/helper/store.ts";
import { readNote } from "../src/core/files.ts";
import { today } from "../src/core/notes.ts";
import type { Api } from "./api-helpers.ts";
import { ALEX, askAbout, helperApi, lineWith, runJobs, saveAnswer, type Setup, SHED, SUMMARY } from "./groups-helpers.ts";

const ENTRY = "Bought cedar boards for the garden shed today. Alex Sample dropped off the permit forms.";
const BITS = [
  { kind: "fact", text: "Cedar boards bought", into: SHED, check: false, from: "Bought cedar boards for the garden shed today." },
  { kind: "todo", text: "Thank Alex for the forms", into: ALEX, check: true, from: "Alex Sample dropped off the permit forms." },
];

interface Item {
  id: string;
  kind: string;
}

interface Ready extends Setup {
  path: string;
  group: { id: string; items: Item[] };
}

async function readyJournal(t: { after: (fn: () => void) => void }): Promise<Ready> {
  const setup = await helperApi(t);
  const saved = await setup.api.call("POST", "/api/journal", { date: "2026-11-23", text: ENTRY, created_at: "2026-11-23T08:15:00" });
  setup.fake.replies.push(good({ care: false, items: BITS }));
  await runJobs(setup.api.root);
  const group = (await setup.api.call("GET", "/api/groups")).data.groups[0];
  return { ...setup, path: saved.data.path, group };
}

const idOf = (group: Ready["group"], kind: string) => group.items.find((i) => i.kind === kind)!.id;
const keep = (api: Api, body: unknown) => api.call("POST", "/api/groups/keep", body);
const unsortedKinds = async (api: Api) => (await api.call("GET", "/api/unsorted")).data.items.map((r: { kind: string; group?: { state: string } }) => [r.kind, r.group?.state]);

test("keep moves an item to the subject the owner picked and clears its check mark", async (t) => {
  const { api, group } = await readyJournal(t);
  const todo = idOf(group, "todo");
  const kept = await keep(api, { id: group.id, keep: [todo], into: { [todo]: SHED } });
  assert.deepEqual([kept.status, lineWith(api.root, SHED, "Thank Alex")?.includes("check"), !!lineWith(api.root, SHED, "Thank Alex"), lineWith(api.root, ALEX, "Thank Alex")], [200, false, true, undefined]);
});

const BAD_MOVES = [
  { name: "into me/", into: "me/now.md", status: 400, error: "A helper never files into me/now.md. Nothing was filed." },
  { name: "outside the note folders", into: "areas/../me/now.md", status: 400, error: "That path is not valid." },
  { name: "into a note that is not there", into: "people/nobody-here.md", status: 400, error: "people/nobody-here.md is gone. Nothing was filed." },
  { name: "into a note that is not a subject", into: "SOURCE", status: 400, error: "is not a subject. Nothing was filed." },
];

for (const c of BAD_MOVES) {
  test(`keep refuses a subject change ${c.name} and files nothing`, async (t) => {
    const { api, group, path } = await readyJournal(t);
    const todo = idOf(group, "todo");
    const into = c.into === "SOURCE" ? path : c.into;
    const r = await keep(api, { id: group.id, keep: [todo], into: { [todo]: into } });
    assert.deepEqual([r.status, r.data.error.endsWith(c.error), lineWith(api.root, ALEX, "Thank Alex"), readNote(api.root, path).meta.sorted], [c.status, true, undefined, false]);
  });
}

test("keep refuses a subject change for an item it does not keep", async (t) => {
  const { api, group } = await readyJournal(t);
  const r = await keep(api, { id: group.id, keep: [idOf(group, "fact")], into: { [idOf(group, "todo")]: SHED } });
  assert.deepEqual([r.status, r.data.error], [400, `Item ${idOf(group, "todo")} is not kept.`]);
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
  const kept = await keep(api, { id: group.id, keep: [idOf(group, "goal_idea")] });
  assert.deepEqual([kept.data.goal_ideas, findJob(api.root, saved.data.job)?.goal_ideas, kept.data.undo_id], [["Build a cabin"], ["Build a cabin"], undefined]);
});
