// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { GoalView } from "@shared/todos/index.ts";
import { isNewGoal, nextTodo, openTargets, stopWords, whenWords } from "@/lib/notes/goal-page.ts";
import { isGoalView } from "@/lib/notes/goals.ts";
import { BARE_GOAL, SAMPLE_GOAL } from "../../screens/goals/goal-fixture.ts";

const TODAY = "2026-11-05";

describe("the line above the goal name", () => {
  it.each([
    ["a date this year", "2026-12-20", "By Dec 20"],
    ["a date 12 months away", "2027-11-05", "By Nov 5, 2027"],
    ["a when in words", "in the summer", "in the summer"],
    ["no when", undefined, undefined],
  ])("for %s", (_name, when, words) => {
    expect(whenWords({ ...SAMPLE_GOAL, when }, TODAY)).toBe(words);
  });

  it("is hidden when the goal is stopped", () => {
    const paused: GoalView = { ...SAMPLE_GOAL, state: "paused", when: "2026-12-20" };
    expect(whenWords(paused, TODAY)).toBeUndefined();
  });
});

describe("the stop words", () => {
  it.each<[string, Partial<GoalView>, string | undefined]>([
    ["active", { state: "active" }, undefined],
    ["paused", { state: "paused", back: "2027-02-01" }, "Back on Feb 1"],
    ["done", { state: "done", stopped: "2025-09-06" }, "Done on Sep 6, 2025"],
    ["archived", { state: "archived", stopped: "2026-11-01" }, "Archived on Nov 1"],
    ["archived with no date", { state: "archived" }, "Archived"],
  ])("for a goal that is %s", (_name, stop, words) => {
    expect(stopWords({ ...SAMPLE_GOAL, ...stop }, TODAY)).toBe(words);
  });
});

describe("what the goal page shows", () => {
  it("the next to-do is the open one with the closest date, never a target", () => {
    const [visit, bag] = SAMPLE_GOAL.toward;
    const goal = {
      ...SAMPLE_GOAL,
      next: SAMPLE_GOAL.targets[0],
      toward: [
        { ...visit!, done: true },
        { ...bag!, text: "Wash the sample boots" },
        { ...bag!, due: "2026-11-09" },
      ],
    };
    expect(nextTodo(goal, TODAY)?.text).toBe("Pack a sample bag");
  });

  it("a stopped goal has no next to-do", () => {
    expect(nextTodo({ ...SAMPLE_GOAL, state: "done" }, TODAY)).toBeUndefined();
  });

  it("leaves out ticked targets and the targets of a subgoal", () => {
    const [target] = SAMPLE_GOAL.targets;
    const goal = {
      ...SAMPLE_GOAL,
      targets: [
        { ...target!, text: "Walk 5 km", done: true },
        { ...target!, text: "Run 3 km", path: "goals/run-more.md" },
        target!,
      ],
    };
    expect(openTargets(goal).map((one) => one.text)).toEqual(["Second sample target"]);
  });

  it.each<[string, Partial<GoalView>, boolean]>([
    ["with only a name", {}, true],
    ["with a why", { why: "Feel strong on hikes." }, false],
    ["with a to-do", { toward: SAMPLE_GOAL.toward }, false],
    ["with only a ticked target", { targets: [{ ...SAMPLE_GOAL.targets[0]!, done: true }] }, true],
  ])("a goal %s is new: %#", (_name, parts, isNew) => {
    expect(isNewGoal({ ...BARE_GOAL, ...parts })).toBe(isNew);
  });
});

describe("a kept copy of a goal", () => {
  it("is good when it has every new field", () => {
    expect(isGoalView(structuredClone(SAMPLE_GOAL))).toBe(true);
  });

  it.each(["state", "ties", "history"])("from before, with no %s, is refused", (field) => {
    const old: Record<string, unknown> = { ...SAMPLE_GOAL };
    delete old[field];
    expect(isGoalView(old)).toBe(false);
  });

  it("from before, with a target that has no rows, is refused", () => {
    const { rows: _rows, ...target } = SAMPLE_GOAL.targets[0]!;
    expect(isGoalView({ ...SAMPLE_GOAL, targets: [target] })).toBe(false);
  });
});
