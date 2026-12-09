// @vitest-environment node
import { describe, expect, it } from "vitest";
import { parseBlocks } from "@/lib/notes/markdown.ts";

const entry = [
  "# Notes",
  "",
  "- 2026-11-14 · Gift ideas for Alex:",
  "  keep it small",
  "  - a blue mug",
  "- 2026-11-15 · Likes tea.",
].join("\n");

function kinds(src: string) {
  return parseBlocks(src).map((b) => b.t);
}

describe("a list next to other blocks", () => {
  it("keeps an unindented paragraph after a list as a paragraph", () => {
    expect(kinds("- Buy cedar boards\nCall the yard on Monday.")).toEqual(["list", "para"]);
  });

  it.each([
    ["a fence", "  ```\n  code\n  ```", ["list", "code"]],
    ["a rule", "  ---", ["list", "hr"]],
    ["a quote", "  > a wise line", ["list", "para"]],
    ["a heading", "  # Next steps", ["list", "para"]],
  ])("does not fold an indented %s into the bullet", (_name, indented, expected) => {
    const blocks = parseBlocks(`- Pour the base\n${indented}`);
    const list = blocks.find((b) => b.t === "list");

    expect(blocks.map((b) => b.t)).toEqual(expected);
    expect(list?.t === "list" && list.items.map((i) => i.text)).toEqual(["Pour the base"]);
  });

  it("parses a to-do line beside a plain bullet as two items", () => {
    const list = parseBlocks("- [ ] Pick a roof colour\n- Ask about the permit").find(
      (b) => b.t === "list",
    );

    expect(list?.t === "list" && list.items.map((i) => i.checked)).toEqual([false, undefined]);
  });
});

describe("a Notes entry with more than one line", () => {
  it("keeps its plain second line inside its own bullet", () => {
    const list = parseBlocks(entry).find((b) => b.t === "list");

    expect(list?.t === "list" && list.items.map((i) => i.text)).toEqual([
      "2026-11-14 · Gift ideas for Alex: keep it small",
      "a blue mug",
      "2026-11-15 · Likes tea.",
    ]);
  });

  it("shows the inner bullet one level under the entry and makes no extra paragraph", () => {
    const blocks = parseBlocks(entry);
    const list = blocks.find((b) => b.t === "list");

    expect(list?.t === "list" && list.items.map((i) => i.level)).toEqual([0, 1, 0]);
    expect(blocks.filter((b) => b.t === "para")).toEqual([]);
  });
});
