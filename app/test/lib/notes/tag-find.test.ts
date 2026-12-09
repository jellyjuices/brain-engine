// @vitest-environment node
import { describe, expect, it } from "vitest";
import { isTagSearch, tagFind } from "@/lib/notes/tag-find.ts";
import { note } from "../../helpers.ts";

const notes = [
  note(
    "projects/shed.md",
    "Weeding the #garden beds\n- [ ] Buy cedar #Garden\n- fact · cedar lasts #wood",
    {
      title: "Shed",
    },
  ),
  note("areas/home.md", "Nothing here", {
    title: "Home",
    tags: ["Garden"],
  }),
  note("areas/car.md", "- [ ] Oil #car"),
  note("areas/yard.md", "- [ ] Rake #garden", {
    title: "Yard",
  }),
];

describe("isTagSearch", () => {
  it.each([
    ["#garden", true],
    ["#GARDEN", true],
    ["garden", false],
    ["#a1b2c3", false],
    ["#", false],
    ["#garden bed", true],
  ])("returns %s for %s", (q, expected) => {
    expect(isTagSearch(q)).toBe(expected);
  });
});

describe("tagFind", () => {
  it.each(["#garden", "#GARDEN"])("finds notes by tag slug case-insensitively: %s", (q) => {
    const result = tagFind(notes, q);
    expect(result.notes.map((n) => n.title)).toEqual(["Home", "Shed"]);
  });

  it("finds lines with the tag slug", () => {
    const result = tagFind(notes, "#GARDEN");
    expect(result.lines).toEqual([
      { path: "projects/shed.md", title: "Shed", text: "Buy cedar #Garden", at: 1 },
      { path: "areas/yard.md", title: "Yard", text: "Rake #garden", at: 0 },
    ]);
  });
});
