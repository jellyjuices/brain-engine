// @vitest-environment node
import { beforeEach, describe, expect, it } from "vitest";
import type { GoalView } from "@shared/todos/index.ts";
import {
  beginGoalFetch,
  endGoalFetch,
  rememberGoalEdit,
  withGoalEdits,
} from "@/lib/sync/goal-edits.ts";
import type { OutboxItem } from "@/lib/sync/outbox.ts";
import { SAMPLE_GOAL } from "../../screens/goals/goal-fixture.ts";

const GOAL = SAMPLE_GOAL.path;
const BAG = `${GOAL}::Pack a sample bag`;

const squat = {
  text: "Squat",
  done: false,
  path: GOAL,
  goal: GOAL,
  rows: [
    { text: "275 lb × 8", done: true, doneAt: "2026-10-18" },
    { text: "285 lb × 8", done: false },
  ],
};

const goal: GoalView = { ...SAMPLE_GOAL, targets: [squat, ...SAMPLE_GOAL.targets], history: [] };

let made = 0;

function queued(kind: string, payload: unknown): OutboxItem {
  return { id: `item-${++made}`, kind, payload, created_at: "2026-11-05T17:00:00.000Z" };
}

function openText(view: GoalView) {
  return view.targets
    .filter((target) => !target.done)
    .map((target) => [target.text, ...target.rows.filter((r) => !r.done).map((r) => r.text)]);
}

function todos(view: GoalView) {
  return view.toward.map((step) => [step.text, step.done, step.due]);
}

beforeEach(() => endGoalFetch(beginGoalFetch()));

describe("a goal with writes that wait in the queue", () => {
  it("a ticked row leaves the open rows and goes to the history", () => {
    const view = withGoalEdits(goal, [
      queued("cross-off", { path: GOAL, text: "Squat", row: "285 lb × 8" }),
    ]);
    expect([openText(view), view.history]).toEqual([
      [["Squat"], ["Second sample target"]],
      [{ date: "2026-11-05", text: "Squat: 285 lb × 8", kind: "row" }],
    ]);
  });

  it("a ticked target is no longer open", () => {
    const view = withGoalEdits(goal, [
      queued("cross-off", { path: GOAL, text: "Second sample target" }),
    ]);
    expect(openText(view)).toEqual([["Squat", "285 lb × 8"]]);
  });

  it("a saved target takes its new words and keeps its ticked rows", () => {
    const view = withGoalEdits(goal, [
      queued("targets", {
        path: GOAL,
        text: "Back squat",
        was: "Squat",
        rows: [{ text: "300 lb × 5" }],
      }),
    ]);
    expect(view.targets[0]).toEqual({
      ...squat,
      text: "Back squat",
      rows: [squat.rows[0], { text: "300 lb × 5", done: false }],
    });
  });

  it("a new target is last, and a deleted one is gone", () => {
    const view = withGoalEdits(goal, [
      queued("targets", { path: GOAL, text: "Row 2 km", rows: [] }),
      queued("targets", { path: GOAL, was: "Squat", remove: true }),
    ]);
    expect(openText(view)).toEqual([["Second sample target"], ["Row 2 km"]]);
  });

  it("a write in the old form is left alone", () => {
    const view = withGoalEdits(goal, [queued("targets", { path: GOAL, texts: ["Row 2 km"] })]);
    expect(view).toEqual(goal);
  });

  it.each([
    ["done", { ref: BAG }, ["Pack a sample bag", true, undefined]],
    ["move", { ref: BAG, when: "2026-11-09" }, ["Pack a sample bag", false, "2026-11-09"]],
    ["move", { ref: BAG, when: "today" }, ["Pack a sample bag", false, "2026-11-05"]],
  ])("a to-do changes at once: %s %o", (kind, payload, after) => {
    expect(todos(withGoalEdits(goal, [queued(kind, payload)]))[1]).toEqual(after);
  });

  it("a repeating to-do comes back on its next day", () => {
    const [visit, bag] = goal.toward;
    const daily = { ...goal, toward: [visit!, { ...bag!, every: "day", due: "2026-11-05" }] };
    const view = withGoalEdits(daily, [queued("done", { ref: BAG })]);
    expect(todos(view)[1]).toEqual(["Pack a sample bag", false, "2026-11-06"]);
  });

  it("a deleted to-do is gone, and a new one is last", () => {
    const view = withGoalEdits(goal, [
      queued("drop", { ref: BAG }),
      queued("goal-todo", { text: "Buy a lifting belt", into: GOAL }),
    ]);
    expect(view.toward.map((step) => step.text)).toEqual([
      "Book a sample visit",
      "Buy a lifting belt",
    ]);
  });

  it("a goal that comes back is active, and a done to-do that comes back is open", () => {
    const view = withGoalEdits(
      {
        ...goal,
        state: "paused",
        back: "2027-02-01",
        toward: [{ ...goal.toward[1]!, done: true }],
      },
      [
        queued("goal-fields", { path: GOAL, base: "h", status: "active" }),
        queued("reopen", { ref: BAG }),
      ],
    );
    expect([view.state, view.back, view.toward[0]?.done]).toEqual(["active", undefined, false]);
  });

  describe("with a link to another goal", () => {
    const mine = { path: GOAL, title: "Sample goal", areas: ["health"] };
    const sleep = { path: "goals/sleep-well.md", title: "Sleep well", areas: ["fitness"] };

    function tie(kind: string) {
      return queued("goal-ties", { path: GOAL, to: sleep.path, kind, ends: [mine, sleep] });
    }

    it("shows the link, and a new word replaces the old one", () => {
      const view = withGoalEdits(goal, [tie("related"), tie("blockedBy")]);
      expect(view.ties).toEqual([{ ...sleep, kind: "blockedBy" }]);
    });

    it("shows no link after it is taken off", () => {
      const tied: GoalView = { ...goal, ties: [{ ...sleep, kind: "related" }] };
      expect(withGoalEdits(tied, [tie("none")]).ties).toEqual([]);
    });

    it.each([
      ["related", "related"],
      ["blockedBy", "blocking"],
      ["blocking", "blockedBy"],
    ])("%s reads as %s on the other goal", (kind, there) => {
      const view = withGoalEdits({ ...goal, ...sleep }, [tie(kind)]);
      expect(view.ties).toEqual([{ ...mine, kind: there }]);
    });
  });

  it("a write for another goal changes nothing", () => {
    const other = queued("goal-todo", { text: "Buy running shoes", into: "goals/run-more.md" });
    expect(withGoalEdits(goal, [other])).toEqual(goal);
  });
});

describe("a goal with a write that the home server just took", () => {
  const tick = { path: GOAL, text: "Squat", row: "285 lb × 8" };

  it("keeps the row away while an older answer is still on its way", () => {
    const older = beginGoalFetch();
    rememberGoalEdit(queued("cross-off", tick));
    endGoalFetch(older);
    expect(openText(withGoalEdits(goal, []))[0]).toEqual(["Squat"]);
  });

  it("trusts the first answer that the home server gave after the write", () => {
    rememberGoalEdit(queued("cross-off", tick));
    endGoalFetch(beginGoalFetch());
    expect(withGoalEdits(goal, [])).toEqual(goal);
  });
});
