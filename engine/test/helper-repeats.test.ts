import { test } from "node:test";
import assert from "node:assert/strict";
import type { GroupItem } from "../src/interface/api-types-jobs.ts";
import { linesOf, matchOf, siftItems } from "../src/helper/repeats.ts";
import { listJobs } from "../src/helper/store.ts";
import { good } from "./helper-fake.ts";
import { askAbout, EMPTY, helperApi, runJobs, saveAnswer, SHED } from "./groups-helpers.ts";

const HOME = "areas/home.md";

const item = (id: string, kind: GroupItem["kind"], text: string): GroupItem => ({ id, kind, text, into: HOME, check: false, from: text });

const MOVE_OUT = [
  item("a", "todo", "Move out"),
  item("b", "note", "Really the only thing that comes to mind is moving out"),
  item("c", "note", "I would rather just move out and it would raise it much higher"),
];

const none = () => [];

test("the move-out batch keeps the to-do and shows both notes as repeats of it", () => {
  const { items, dropped, repeats } = siftItems(MOVE_OUT, none, []);
  assert.deepEqual(
    [items.map((i) => [i.id, i.repeat]), dropped, repeats],
    [[["a", undefined], ["b", "Move out"], ["c", "Move out"]], 0, 2],
  );
});

test("an exact repeat in the same batch is dropped, whatever its case and marks", () => {
  const { items, dropped } = siftItems([item("a", "todo", "Move out"), item("b", "todo", "move out!")], none, []);
  assert.deepEqual([items.map((i) => i.id), dropped], [["a"], 1]);
});

test("a near repeat in the same batch merges into the first one", () => {
  const { items, dropped } = siftItems([item("a", "todo", "Pack the kitchen boxes"), item("b", "todo", "pack kitchen boxes soon")], none, []);
  assert.deepEqual([items.map((i) => i.id), dropped], [["a"], 1]);
});

test("a to-do the subject has already is dropped, and a like one is shown as a repeat", () => {
  const body = "## To-dos\n\n- [ ] Move out · by helper\n\n## Notes\n\n- 2026-12-01 · feeling · I want to paint the hall blue · by helper\n";
  const stored = (into: string) => (into === HOME ? linesOf(body) : []);
  const { items, dropped } = siftItems([item("a", "todo", "move out"), item("b", "todo", "Paint the hall blue this spring")], stored, []);
  assert.deepEqual([items.map((i) => [i.id, i.repeat]), dropped], [[["b", "I want to paint the hall blue"]], 1]);
});

test("a to-do the subject has done already can be proposed again", () => {
  const stored = () => linesOf("## To-dos\n\n- [x] Move out · by helper\n");
  const { items, dropped } = siftItems([item("a", "todo", "Move out")], stored, []);
  assert.deepEqual([items.map((i) => [i.id, i.repeat]), dropped], [[["a", undefined]], 0]);
});

test("an item already waiting on another Sort card is shown as a repeat, never dropped", () => {
  const { items, dropped } = siftItems([item("a", "todo", "Move out")], none, ["move out"]);
  assert.deepEqual([items.map((i) => [i.id, i.repeat]), dropped], [[["a", "move out"]], 0]);
});

test("items that only share one word stay apart", () => {
  const { items, repeats } = siftItems([item("a", "todo", "Call Sam about the boxes"), item("b", "fact", "Sam lives near the park"), item("c", "note", "I feel calm today")], none, []);
  assert.deepEqual([items.length, repeats], [3, 0]);
});

test("a summary job that gives one idea as a to-do and a note keeps only the to-do", async (t) => {
  const { api, fake } = await helperApi(t);
  askAbout(api.root, "now", "full");
  await saveAnswer(api);
  const from = "I need to buy cedar boards on Friday.";
  fake.replies.push(good({ ...EMPTY, todos: [{ text: "Order lumber on Friday", into: SHED, check: false, from }], notes: [{ text: "I need to order lumber on Friday", into: SHED, check: false, from }] }));
  await runJobs(api.root);
  const [job] = listJobs(api.root);
  assert.deepEqual([job.items?.map((i) => [i.kind, i.text]), job.result?.counts.dropped], [[["todo", "Order lumber on Friday"]], 1]);
});

test("a summary job leaves out a to-do the subject has open already", async (t) => {
  const { api, fake } = await helperApi(t);
  askAbout(api.root, "now", "full");
  await saveAnswer(api);
  fake.replies.push(good({ ...EMPTY, todos: [{ text: "Buy cedar boards", into: SHED, check: false, from: "I need to buy cedar boards on Friday." }] }));
  await runJobs(api.root);
  const [job] = listJobs(api.root);
  assert.deepEqual([job.items, job.result?.counts.dropped], [[], 1]);
});

test("match levels go from same to near to like", () => {
  assert.deepEqual(
    [matchOf("Move out.", "move out"), matchOf("moving out", "move out"), matchOf("pack kitchen boxes", "pack the kitchen boxes now"), matchOf("move out", "really want to move out of here"), matchOf("call Sam", "buy milk")],
    ["same", "same", "near", "like", undefined],
  );
});
