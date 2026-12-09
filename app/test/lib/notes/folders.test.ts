// @vitest-environment node
import { describe, expect, it } from "vitest";
import { folderRows } from "@/lib/notes/folders.ts";
import { note } from "../../helpers.ts";

function journal(slug: string, title: string, date: string) {
  return note(`journal/${slug}.md`, "Felt calm after the walk.", {
    title,
    type: "Journal",
    meta: { type: "Journal", date },
  });
}

describe("folder rows", () => {
  it("lists journal entries newest added first, not by title", () => {
    const notes = [
      journal("2026-11-20-0815-a-slow-morning", "A slow morning", "2026-11-20T08:15"),
      journal("2026-11-22-2140-zoo-with-sam", "Zoo with Sam", "2026-11-22T21:40"),
      journal("2026-11-22-0705-before-work", "Before work", "2026-11-22T07:05"),
    ];

    const rows = folderRows(notes, "journal");

    expect(rows.map((r) => r.title)).toEqual(["Zoo with Sam", "Before work", "A slow morning"]);
  });

  it("keeps other folders in title order", () => {
    const notes = [
      note("people/zara-okafor.md", "# Who", { title: "Zara Okafor", type: "Person" }),
      note("people/alex-sample.md", "# Who", { title: "Alex Sample", type: "Person" }),
    ];

    const rows = folderRows(notes, "people");

    expect(rows.map((r) => r.title)).toEqual(["Alex Sample", "Zara Okafor"]);
  });
});
