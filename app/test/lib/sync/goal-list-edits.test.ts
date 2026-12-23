// @vitest-environment node
import { afterEach, describe, expect, it } from "vitest";
import type { GoalLists, GoalSummary } from "@shared/todos/index.ts";
import { forgetGoalEdit, rememberGoalEdit } from "@/lib/sync/goal-edits.ts";
import { listEdits, withGoalListEdits } from "@/lib/sync/goal-list-edits.ts";
import type { OutboxItem } from "@/lib/sync/outbox.ts";
import { listedGoal } from "../../screens/goals/goals-setup.tsx";

const BELT = {
  text: "Buy a belt",
  done: false,
  path: "goals/squat-more.md",
  goal: "goals/squat-more.md",
  ref: "goals/squat-more.md::Buy a belt",
};
const first = listedGoal("squat-more", "Squat more", { order: 1, next: BELT });
const dated = listedGoal("run-far", "Run far", { when: "2027-03-01" });
const ticked = listedGoal("cook", "Cook", { lastTick: "2026-10-30" });
const plain = listedGoal("read-more", "Read more");
const paused = listedGoal("paint", "Paint", { state: "paused", back: "2026-12-10" });
const done = listedGoal("fix-bike", "Fix the bike", { state: "done", stopped: "2026-10-01" });

const lists: GoalLists = { goals: [first, dated, ticked, plain], stopped: [paused, done] };

let made = 0;

function queued(kind: string, payload: unknown): OutboxItem {
  return { id: `item-${++made}`, kind, payload, created_at: "2026-11-05T17:00:00.000Z" };
}

function fields(goal: GoalSummary, change: object) {
  return queued("goal-fields", { path: goal.path, base: "h", ...change });
}

function titles({ goals, stopped }: GoalLists) {
  return [goals, stopped].map((list) => list.map((goal) => goal.title));
}

afterEach(() => listEdits.end(listEdits.begin()));

describe("the lists of goals with writes that wait", () => {
  it.each([
    {
      name: "a pause goes between the paused goals by its date",
      item: fields(first, { status: "paused", back: "2026-12-20" }),
      after: [
        ["Run far", "Cook", "Read more"],
        ["Paint", "Squat more", "Fix the bike"],
      ],
    },
    {
      name: "a done goal is the first of the goals that stopped for good",
      item: fields(ticked, { status: "done" }),
      after: [
        ["Squat more", "Run far", "Read more"],
        ["Paint", "Cook", "Fix the bike"],
      ],
    },
    {
      name: "a goal that comes back goes to its place in the active goals",
      item: fields(paused, { status: "active" }),
      after: [["Squat more", "Run far", "Cook", "Paint", "Read more"], ["Fix the bike"]],
    },
    {
      name: "a closer date moves a goal up, under the own order of the owner",
      item: fields(plain, { when: "2026-12-01" }),
      after: [
        ["Squat more", "Read more", "Run far", "Cook"],
        ["Paint", "Fix the bike"],
      ],
    },
    {
      name: "a new name shows tidy",
      item: fields(first, { title: " Squat · heavy " }),
      after: [
        ["Squat - heavy", "Run far", "Cook", "Read more"],
        ["Paint", "Fix the bike"],
      ],
    },
    {
      name: "a deleted goal leaves the active goals",
      item: queued("note-delete", { path: first.path }),
      after: [
        ["Run far", "Cook", "Read more"],
        ["Paint", "Fix the bike"],
      ],
    },
    {
      name: "a deleted goal leaves the stopped goals",
      item: queued("note-delete", { path: done.path }),
      after: [["Squat more", "Run far", "Cook", "Read more"], ["Paint"]],
    },
    {
      name: "a new order puts the named goals first",
      item: queued("goal-order", { paths: [plain.path, ticked.path] }),
      after: [
        ["Read more", "Cook", "Squat more", "Run far"],
        ["Paint", "Fix the bike"],
      ],
    },
  ])("$name", ({ item, after }) => {
    expect(titles(withGoalListEdits(lists, [item]))).toEqual(after);
  });

  it("new life areas show on the goal", () => {
    const { goals } = withGoalListEdits(lists, [fields(first, { areas: ["home"] })]);
    expect(goals[0]?.areas).toEqual(["home"]);
  });

  it("a goal that is paused again and comes back does not say Back today", () => {
    const back = { ...first, back: "2026-11-05", backToday: true };
    const items = [
      fields(back, { status: "paused", back: "2026-12-01" }),
      fields(back, { status: "active" }),
    ];
    const { goals } = withGoalListEdits({ goals: [back], stopped: [] }, items);
    expect([goals[0]?.backToday, goals[0]?.back]).toEqual([false, undefined]);
  });

  it("new words for the next to-do show, and a tick takes it away", () => {
    const words = queued("edit-todo", { ref: BELT.ref, text: "Buy a leather belt" });
    const tick = queued("done", { ref: `${first.path}::Buy a leather belt` });
    const nexts = [[words], [words, tick]].map(
      (items) => withGoalListEdits(lists, items).goals[0]?.next?.ref,
    );
    expect(nexts).toEqual([`${first.path}::Buy a leather belt`, undefined]);
  });

  it("the same lists come back when no write is for a goal", () => {
    const other = queued("done", { ref: "areas/home.md::Water the plants" });
    expect(withGoalListEdits(lists, [other])).toBe(lists);
  });
});

describe("the lists of goals after the home server took a write", () => {
  it("keep the change until the first answer from after the write", () => {
    const older = listEdits.begin();
    rememberGoalEdit(fields(first, { status: "done" }));
    listEdits.end(older);
    const before = titles(withGoalListEdits(lists, []))[0];
    listEdits.end(listEdits.begin());
    expect([before, titles(withGoalListEdits(lists, []))[0]]).toEqual([
      ["Run far", "Cook", "Read more"],
      ["Squat more", "Run far", "Cook", "Read more"],
    ]);
  });

  it("drop the change when the owner takes it back", () => {
    const item = fields(first, { status: "done" });
    rememberGoalEdit(item);
    forgetGoalEdit(item.id);
    expect(withGoalListEdits(lists, [])).toBe(lists);
  });
});
