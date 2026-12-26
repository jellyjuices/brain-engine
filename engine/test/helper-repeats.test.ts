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

test("an exact repeat and a near repeat in the same batch merge into the first one", () => {
  const { items, dropped } = siftItems([item("a", "todo", "Pack the kitchen boxes"), item("b", "todo", "pack the kitchen boxes!"), item("c", "todo", "pack kitchen boxes soon")], none, []);
  assert.deepEqual([items.map((i) => i.id), dropped], [["a"], 2]);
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

test("a to-do a goal target says already is left out, and one open elsewhere is marked as a repeat", () => {
  const stored = (path: string) => (path === "goals/build-a-cabin.md" ? ["Get a cabin permit"] : []);
  const brain = { todos: ["Get a cabin permit", "Call the land agent"], goals: [] };
  const { items, dropped } = siftItems(
    [
      { ...item("a", "todo", "get the cabin permit"), toward: "goals/build-a-cabin.md" },
      item("b", "todo", "Call the land agent"),
      item("c", "todo", "Buy an axe"),
    ],
    stored,
    [],
    brain,
  );
  assert.deepEqual(
    [items.map((i) => [i.text, i.repeat]), dropped],
    [
      [
        ["Call the land agent", "Call the land agent"],
        ["Buy an axe", undefined],
      ],
      1,
    ],
  );
});

test("a goal idea the brain has as a goal is left out, and a near one is marked as a repeat", () => {
  const brain = { todos: [], goals: ["Build a cabin", "Run a marathon"] };
  const ideas = [
    item("a", "goal_idea", "Build a cabin"),
    item("b", "goal_idea", "Run a full marathon"),
    item("c", "goal_idea", "Learn French"),
  ];
  const { items, dropped } = siftItems(ideas, () => [], [], brain);
  assert.deepEqual(
    [items.map((i) => [i.text, i.repeat]), dropped],
    [
      [
        ["Run a full marathon", "Run a marathon"],
        ["Learn French", undefined],
      ],
      1,
    ],
  );
});

test("a summary job keeps one of a to-do and a note with one idea, and leaves out a to-do the subject has open", async (t) => {
  const { api, fake } = await helperApi(t);
  askAbout(api.root, "now", "full");
  await saveAnswer(api);
  const from = "I need to buy cedar boards on Friday.";
  const todo = (text: string) => ({ text, into: SHED, check: false, from });
  fake.replies.push(good({ ...EMPTY, todos: [todo("Order lumber on Friday"), todo("Buy cedar boards")], notes: [todo("I need to order lumber on Friday")] }));
  await runJobs(api.root);
  const [job] = listJobs(api.root);
  assert.deepEqual([job.items?.map((i) => [i.kind, i.text]), job.result?.counts.dropped], [[["todo", "Order lumber on Friday"]], 2]);
});

test("match levels go from same to near to like", () => {
  assert.deepEqual(
    [matchOf("Move out.", "move out"), matchOf("moving out", "move out"), matchOf("pack kitchen boxes", "pack the kitchen boxes now"), matchOf("move out", "really want to move out of here"), matchOf("call Sam", "buy milk")],
    ["same", "same", "near", "like", undefined],
  );
});
