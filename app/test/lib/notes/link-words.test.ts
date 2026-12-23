// @vitest-environment node
import { describe, expect, it } from "vitest";
import { freeTexts } from "@/lib/notes/goal-tabs.ts";
import { picker } from "@/lib/notes/live-marks.ts";
import { plainText } from "@/lib/notes/search.ts";
import { todoTitle } from "@/lib/notes/todo-title.ts";
import type { GoalView } from "@shared/todos/index.ts";

const LINKS = "See [Robin](../people/robin.md), [](x.md) and ![map](map.png)";

describe("link words", () => {
  it("search text shows each link as its words on one line", () => {
    expect(plainText(`${LINKS}\n  [[Wiki]] **bold**`)).toBe(
      "See Robin, and !map [[Wiki]] **bold**",
    );
  });

  it("goal free text shows each link as its words and keeps the lines", () => {
    const goal = { description: `${LINKS}\n\n- next`, notes: "" } as unknown as GoalView;
    expect(freeTexts(goal)).toEqual([
      { field: "description", text: "See Robin,  and !map\n\n- next" },
    ]);
  });
});

describe("todoTitle", () => {
  it.each([
    ["2026-11-23 Call @Robin", "Call"],
    ["Call @Robin about [it](a.md) 2026-11-23", "Call about it"],
    ["2026-11-23 Call 2026-11-23", "Call 2026-11-23"],
    ["Pay on 2026-11-23 the rent", "Pay on 2026-11-23 the rent"],
    ["Ask @Sam and @Samantha", "Ask and"],
    ["Ask @Sam for @Sam's keys", "Ask for keys"],
    ["Ask @Sam_, robin@example.com", "Ask _, robin@example.com"],
  ])("%s", (text, title) => {
    expect(todoTitle(text)).toBe(title);
  });
});

describe("picker", () => {
  it("matches a picked word with regex signs only as typed", () => {
    const found = picker({ names: ["A.B (x)"], tags: ["c++"] })!;
    expect(found.exec("ask @A.B (x) now")?.[0]).toBe("@A.B (x)");
    expect(found.exec("learn #c++ now")?.[0]).toBe("#c++");
    expect(found.exec("ask @AxB x")).toBeNull();
  });
});
