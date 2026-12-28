// @vitest-environment node
import { beforeEach, describe, expect, it } from "vitest";
import type { GoalStep, GoalView } from "@shared/todos/index.ts";
import { beginGoalFetch, endGoalFetch, withGoalEdits } from "@/lib/sync/goal-edits.ts";
import type { OutboxItem } from "@/lib/sync/outbox.ts";
import { SAMPLE_GOAL } from "../../screens/goals/goal-fixture.ts";

const GOAL = SAMPLE_GOAL.path;
const BELT = `${GOAL}::Buy a lifting belt`;

function belt(more: Partial<GoalStep> = {}): GoalView {
  const step = { text: "Buy a lifting belt", done: false, path: GOAL, goal: GOAL, ref: BELT };
  return { ...SAMPLE_GOAL, toward: [{ ...step, ...more }] };
}

let made = 0;

function queued(kind: string, payload: unknown): OutboxItem {
  return { id: `item-${++made}`, kind, payload, created_at: "2026-11-05T17:00:00.000Z" };
}

function shown(goal: GoalView, ...items: OutboxItem[]) {
  return withGoalEdits(goal, items).toward.map(({ text, ref, done, due, every, priority }) =>
    JSON.parse(JSON.stringify({ text, ref, done, due, every, priority })),
  );
}

beforeEach(() => endGoalFetch(beginGoalFetch()));

describe("a to-do of a goal with a change that waits", () => {
  it.each([
    { typed: "Buy a leather belt", saved: "Buy a leather belt" },
    { typed: "Buy a belt · due 2026-12-01", saved: "Buy a belt - due 2026-12-01" },
    { typed: "Buy a belt · · today", saved: "Buy a belt -" },
  ])("new words $typed read and have the ref $saved, with the same date", ({ typed, saved }) => {
    const goal = belt({ due: "2026-11-09", priority: "high" });
    expect(shown(goal, queued("edit-todo", { ref: BELT, text: typed }))).toEqual([
      { text: saved, ref: `${GOAL}::${saved}`, done: false, due: "2026-11-09", priority: "high" },
    ]);
  });

  it("a tick after new words lands on the to-do with the new words", () => {
    const items = [
      queued("edit-todo", { ref: BELT, text: "Buy a leather belt" }),
      queued("done", { ref: `${GOAL}::Buy a leather belt` }),
    ];
    expect(shown(belt(), ...items)).toEqual([
      { text: "Buy a leather belt", ref: `${GOAL}::Buy a leather belt`, done: true },
    ]);
  });

  it.each([
    { picked: "high", after: "high" },
    { picked: "normal", after: undefined },
  ])("the priority $picked shows as $after", ({ picked, after }) => {
    const [step] = shown(
      belt({ priority: "low" }),
      queued("edit-todo", { ref: BELT, priority: picked }),
    );
    expect(step.priority).toBe(after);
  });

  it("one save changes the words, the day and the priority, and a move to a subject takes it off", () => {
    const save = { ref: BELT, text: "Buy a leather belt", when: "2026-11-12", priority: "high" };
    const moved = { ref: BELT, into: "places/gym.md" };
    expect([
      shown(belt(), queued("edit-todo", save)),
      shown(belt(), queued("edit-todo", moved)),
    ]).toEqual([
      [
        {
          text: "Buy a leather belt",
          ref: `${GOAL}::Buy a leather belt`,
          done: false,
          due: "2026-11-12",
          priority: "high",
        },
      ],
      [],
    ]);
  });

  it("a skip moves a repeating to-do to its next day, still open", () => {
    const daily = belt({ every: "week", due: "2026-11-05" });
    expect(shown(daily, queued("skip", { ref: BELT }))).toEqual([
      { text: "Buy a lifting belt", ref: BELT, done: false, every: "week", due: "2026-11-12" },
    ]);
  });

  it("a stopped repeat keeps the date and does not come back after a tick", () => {
    const daily = belt({ every: "week", due: "2026-11-05" });
    const stop = queued("stop-repeat", { ref: BELT });
    expect([shown(daily, stop), shown(daily, stop, queued("done", { ref: BELT }))]).toMatchObject([
      [{ done: false, due: "2026-11-05" }],
      [{ done: true }],
    ]);
  });

  it("a tick goes to the open to-do when a ticked one has the same words", () => {
    const twice = belt();
    const goal = { ...twice, toward: [{ ...twice.toward[0]!, done: true }, ...twice.toward] };
    expect(shown(goal, queued("done", { ref: BELT })).map((step) => step.done)).toEqual([
      true,
      true,
    ]);
  });
});

describe("a to-do that was added to a goal and waits", () => {
  it.each([
    { typed: "Friday: buy chalk", saved: "buy chalk", due: "2026-11-06" },
    { typed: "someday: buy chalk", saved: "buy chalk", due: undefined },
    { typed: "Buy chalk tomorrow", saved: "Buy chalk tomorrow", due: "2026-11-06" },
    { typed: "Buy chalk · 2 blocks", saved: "Buy chalk - 2 blocks", due: undefined },
    { typed: "Coach: ask for a plan", saved: "Coach: ask for a plan", due: undefined },
  ])("$typed reads as the home server saves it", ({ typed, saved, due }) => {
    const goal = { ...SAMPLE_GOAL, toward: [] };
    const add = queued("goal-todo", { text: typed, into: GOAL });
    expect(shown(goal, add)).toEqual([
      { text: saved, ref: `${GOAL}::${saved}`, done: false, ...(due && { due }) },
    ]);
  });

  it("typed priority words become the priority", () => {
    const add = queued("goal-todo", { text: "Buy chalk · priority high", into: GOAL });
    expect(shown({ ...SAMPLE_GOAL, toward: [] }, add)).toEqual([
      { text: "Buy chalk", ref: `${GOAL}::Buy chalk`, done: false, priority: "high" },
    ]);
  });

  it("words that the home server saves as a note show no to-do", () => {
    const add = queued("goal-todo", { text: "note: chalk is cheap", into: GOAL });
    expect(shown({ ...SAMPLE_GOAL, toward: [] }, add)).toEqual([]);
  });
});
