import { describe, expect, it } from "vitest";
import { goalsOf, withoutGoalSection } from "@/lib/notes/goals.ts";
import { noteHref } from "@/lib/notes/model.ts";
import { note } from "../../helpers.ts";

const GOAL = note(
  "goals/sample-goal.md",
  "# Targets\n\n- [ ] Hike 10 km\n\n# People\n\n- [Alex Sample](../people/alex-sample.md)\n",
  { type: "Goal", title: "Sample goal", meta: { areas: ["health", "fitness"] } },
);
const OLD_GOAL = note(".archive/goals/old-goal.md", "# Targets\n", {
  type: "Goal",
  title: "Old goal",
});
const ALEX = note("people/alex-sample.md", "# Notes\n\nMet at the trail.\n", {
  type: "Person",
  title: "Alex Sample",
});
const SHOES = note(
  "decisions/pick-shoes.md",
  "# Options\n\nTwo pairs.\n\n# Goals\n\n- [Sample goal](../goals/sample-goal.md)\n- [Old goal](../.archive/goals/old-goal.md)\n\n# Decided\n\nThe blue pair.\n",
  { type: "Decision", title: "Pick shoes?" },
);

describe("goals a note relates to", () => {
  it.each([
    ["a person the goal lists", ALEX],
    ["a decision that lists the goal", SHOES],
  ])("%s shows the live goal once, with its areas", (_, subject) => {
    expect(goalsOf([GOAL, OLD_GOAL, ALEX, SHOES], subject)).toEqual([
      { path: "goals/sample-goal.md", title: "Sample goal", areas: ["health", "fitness"] },
    ]);
  });

  it("a goal does not list itself", () => {
    expect(goalsOf([GOAL, ALEX], GOAL)).toEqual([]);
  });

  it("takes the # Goals section out of the shown body and keeps the rest", () => {
    expect(withoutGoalSection(SHOES.body)).toBe(
      "# Options\n\nTwo pairs.\n\n# Decided\n\nThe blue pair.\n",
    );
  });
});

describe("note links", () => {
  it.each([
    ["goals/sample-goal.md", "/goal/goals/sample-goal.md"],
    ["people/alex-sample.md", "/note/people/alex-sample.md"],
    [".archive/goals/old-goal.md", "/note/.archive/goals/old-goal.md"],
  ])("%s opens %s", (path, href) => {
    expect(noteHref(path)).toBe(href);
  });
});
