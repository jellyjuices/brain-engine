// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseRich, richMarkdown } from "@/lib/notes/rich-text.ts";

const STARTER = join(import.meta.dirname, "../../../../starter");

const starterNotes = readdirSync(STARTER, { recursive: true, encoding: "utf8" })
  .filter((name) => name.endsWith(".md"))
  .sort()
  .map((name) => [name, readFileSync(join(STARTER, name), "utf8")] as const);

const PARAGRAPH = [
  "# Plans for the week",
  "",
  "Call **Maya** about the *garden* and the _roof_ before Friday, then write it up.",
  "- [ ] Pay the invoice · due 2026-11-09",
  "- [x] Book the visit · done 2026-11-05",
  "- A plain bullet with a [link](../people/maya.md) and a #tag",
  "A line with snake_case_words, 2 * 3 * 4 and a lone * star.",
  "",
].join("\n");

const LONG_NOTE = Array.from({ length: 150 }, () => PARAGRAPH).join("\n");

describe("one box round trip", () => {
  it("has starter notes to check", () => {
    expect(starterNotes.length).toBeGreaterThan(5);
  });

  it.each(starterNotes)("starter note %s comes back letter for letter", (_name, markdown) => {
    expect(richMarkdown(parseRich(markdown))).toBe(markdown);
  });

  it("a long note comes back letter for letter", () => {
    expect(LONG_NOTE.split(/\s+/).length).toBeGreaterThan(3000);
    expect(richMarkdown(parseRich(LONG_NOTE))).toBe(LONG_NOTE);
  });

  it("a table comes back letter for letter", () => {
    const table = [
      "| Plant | Sun |  Note |",
      "|:------|:---:|------:|",
      "| **Basil** | full | a \\| b |",
      "| [Mint](mint.md) | part | _spreads_ |",
    ].join("\n");
    expect(richMarkdown(parseRich(table))).toBe(table);
  });

  it.each([
    ["Call *mom* now", "Call *mom* now"],
    ["Call _mom_ now", "Call _mom_ now"],
    ["A *star* and an _under_ in one line", "A *star* and an _under_ in one line"],
    ["**bold *both* bold**", "**bold *both* bold**"],
  ])("keeps the owner's italic mark in %s", (markdown, saved) => {
    expect(richMarkdown(parseRich(markdown))).toBe(saved);
  });
});
