// @vitest-environment node
import { describe, expect, it } from "vitest";
import { knownTags, tagChange } from "@/lib/notes/tag-order.ts";

describe("tagChange", () => {
  it("computes add and remove by lower case", () => {
    expect(tagChange(["Garden", "spring"], ["garden", "Errand"])).toEqual({
      add: ["Errand"],
      remove: ["spring"],
    });
  });
});

describe("knownTags", () => {
  it("reads tags and tags in body, first seen wins", () => {
    const notes = [{ tags: ["Home"], body: "- [ ] x #Garden #home" }];
    expect(knownTags(notes)).toEqual(["Garden", "Home"]);
  });
});
