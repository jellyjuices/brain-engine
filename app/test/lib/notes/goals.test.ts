// @vitest-environment node
import { describe, expect, it } from "vitest";
import { withoutGoalSection } from "@/lib/notes/goals.ts";
import { noteHref } from "@/lib/notes/model.ts";
import { note } from "../../helpers.ts";

const SHOES = note(
  "decisions/pick-shoes.md",
  "# Options\n\nTwo pairs.\n\n# Goals\n\n- [Sample goal](../goals/sample-goal.md)\n- [Old goal](../.archive/goals/old-goal.md)\n\n# Decided\n\nThe blue pair.\n",
  { type: "Decision", title: "Pick shoes?" },
);

describe("goal section", () => {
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
