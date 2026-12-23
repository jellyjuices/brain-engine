// @vitest-environment node
import { describe, expect, it } from "vitest";
import { areaChoices, goalRequest } from "@/lib/notes/goal-draft.ts";
import { fixture } from "../../helpers.ts";

describe("goalRequest", () => {
  it("makes a Goal with only a tidy title", () => {
    expect(goalRequest("  Get   strong ")).toEqual({
      type: "Goal",
      title: "Get strong",
      areas: [],
    });
  });

  it("names the idea it came from", () => {
    expect(goalRequest("Get strong", "0a1b2c3d:aaaaaa:0")).toEqual({
      type: "Goal",
      title: "Get strong",
      areas: [],
      idea: "0a1b2c3d:aaaaaa:0",
    });
  });
});

describe("areaChoices", () => {
  it("lists each life area note by its slug and title", () => {
    expect(areaChoices(fixture())).toEqual([{ slug: "fitness", title: "Fitness" }]);
  });
});
