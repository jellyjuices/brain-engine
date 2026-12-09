// @vitest-environment node
import { describe, expect, it } from "vitest";
import { linkCount } from "@/lib/notes/link-count.ts";
import { note } from "../../helpers.ts";

describe("linkCount", () => {
  it("returns 0 when no notes link to the path", () => {
    const notes = [note("people/ali.md", "No links here.", { title: "Ali" })];
    expect(linkCount(notes, "people/ali.md")).toBe(0);
  });

  it("returns the count of notes that link to the path", () => {
    const ali = note("people/ali.md", "No links here.", { title: "Ali" });
    const sam = note("people/sam.md", "See [Ali](ali.md).", { title: "Sam" });
    const jay = note("people/jay.md", "Ask [Ali](ali.md) too.", { title: "Jay" });
    const notes = [ali, sam, jay];
    expect(linkCount(notes, "people/ali.md")).toBe(2);
  });

  it("counts each linking line, not each note", () => {
    const ali = note("people/ali.md", "No links here.", { title: "Ali" });
    const sam = note("people/sam.md", "See [Ali](ali.md).\nAnd again [Ali](ali.md).", {
      title: "Sam",
    });
    expect(linkCount([ali, sam], "people/ali.md")).toBe(2);
  });

  it("does not count the note itself", () => {
    const ali = note("people/ali.md", "See [Ali](ali.md).", { title: "Ali" });
    const notes = [ali];
    expect(linkCount(notes, "people/ali.md")).toBe(0);
  });
});
