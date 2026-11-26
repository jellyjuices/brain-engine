import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { good, helperOn } from "./helper-fake.ts";
import { readNote } from "../src/core/files.ts";
import type { Api } from "./api-helpers.ts";
import { ALEX, askAbout, helperApi, lineWith, runJobs, saveAnswer, SHED } from "./groups-helpers.ts";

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

test("keep into a new subject makes the subject and files the item there in one change", async (t) => {
  const { api, group } = await readyJournal(t);
  const todo = idOf(group.items, "todo");
  const kept = await keep(api, { id: group.id, keep: [todo], new: { [todo]: { type: "Group", name: "Cedar Club" } } });
  assert.deepEqual(
    [kept.status, readNote(api.root, CLUB).meta.title, !!lineWith(api.root, CLUB, "Thank Alex"), lineWith(api.root, ALEX, "Thank Alex"), typeof kept.data.undo_id],
    [200, "Cedar Club", true, undefined, "string"],
  );
});

test("one undo takes back the new subject and the item filed in it", async (t) => {
  const { api, group, path } = await readyJournal(t);
  const todo = idOf(group.items, "todo");
  const kept = await keep(api, { id: group.id, keep: [todo], new: { [todo]: { type: "Group", name: "Cedar Club" } } });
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

test("keep refuses a new subject of a type that cannot be made, and files nothing", async (t) => {
  const { api, group } = await readyJournal(t);
  const todo = idOf(group.items, "todo");
  const r = await keep(api, { id: group.id, keep: [todo], new: { [todo]: { type: "Lens", name: "Cedar Club" } } });
  assert.deepEqual([r.status, r.data.error.startsWith(`"new.${todo}.type" must be one of`), existsSync(join(api.root, CLUB))], [400, true, false]);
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

const BAD_NEW = [
  { name: "an empty name", body: (id: string) => ({ keep: [id], new: { [id]: { type: "Group", name: "" } } }), error: (id: string) => `Missing "new.${id}.name".` },
  { name: "a name of only spaces", body: (id: string) => ({ keep: [id], new: { [id]: { type: "Group", name: "   " } } }), error: (id: string) => `Missing "new.${id}.name".` },
  { name: "an item it does not keep", body: (id: string) => ({ keep: [], new: { [id]: { type: "Group", name: "Cedar Club" } } }), error: (id: string) => `Item ${id} is not kept.` },
  { name: "an item that also has into", body: (id: string) => ({ keep: [id], into: { [id]: SHED }, new: { [id]: { type: "Group", name: "Cedar Club" } } }), error: (id: string) => `Pass "into" or "new" for item ${id}, not both.` },
];

for (const c of BAD_NEW) {
  test(`keep refuses a new subject for ${c.name} and files nothing`, async (t) => {
    const { api, group, path } = await readyJournal(t);
    const todo = idOf(group.items, "todo");
    const r = await keep(api, { id: group.id, ...c.body(todo) });
    assert.deepEqual([r.status, r.data.error, existsSync(join(api.root, CLUB)), readNote(api.root, path).meta.sorted], [400, c.error(todo), false, false]);
  });
}

test("a keep with a new subject from an older read is 409 and makes no subject", async (t) => {
  const { api, group } = await readyJournal(t);
  const todo = idOf(group.items, "todo");
  const r = await keep(api, { id: group.id, run: 0, keep: [todo], new: { [todo]: { type: "Group", name: "Cedar Club" } } });
  assert.deepEqual([r.status, existsSync(join(api.root, CLUB))], [409, false]);
});

test("a keep with a new subject on a group that is done is 409 and makes no subject", async (t) => {
  const { api, group } = await readyJournal(t);
  const todo = idOf(group.items, "todo");
  await keep(api, { id: group.id, keep: [] });
  const r = await keep(api, { id: group.id, keep: [todo], new: { [todo]: { type: "Group", name: "Cedar Club" } } });
  assert.deepEqual([r.status, existsSync(join(api.root, CLUB))], [409, false]);
});

test("the group list counts answers saved before the helper was on, and not once they are queued", async (t) => {
  const { api, fake } = await helperApi(t, false);
  askAbout(api.root, "now", "full");
  await saveAnswer(api);
  helperOn(fake.url);
  const before = (await api.call("GET", "/api/groups")).data.older;
  await api.call("POST", "/api/groups/queue", {});
  const after = (await api.call("GET", "/api/groups")).data.older;
  assert.deepEqual([before, after], [1, undefined]);
});
