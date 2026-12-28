import { describe, expect, it } from "vitest";
import type { ChangeLine } from "@/lib/sync/changes-api.ts";
import { lineTitle, timelineMonths } from "@/lib/notes/timeline.ts";
import { timelineHref } from "@/lib/notes/model.ts";

const SAM = "people/sam-okafor.md";

const LINES: ChangeLine[] = [
  { date: "2026-12-07", text: "Sam is now vegetarian.", path: SAM, origin: "helper" },
  { date: "2026-11-28", text: "New address: 41 Grace St.", path: SAM, origin: "file" },
  { date: "2026-11-28", text: "Wants a small party.", path: SAM, origin: "you" },
  { date: "2026-11-14", text: "Likes the Raptors.", path: SAM, origin: "you" },
];

describe("timelineHref", () => {
  it("encodes spaces in the path", () => {
    expect(timelineHref("people/Sam Okafor.md")).toBe("/timeline/people/Sam%20Okafor.md");
  });

  it("returns a simple path unchanged", () => {
    expect(timelineHref("inbox/draft.md")).toBe("/timeline/inbox/draft.md");
  });

  it("keeps the slashes and dashes in the path", () => {
    expect(timelineHref("goals/run-a-10k.md")).toBe("/timeline/goals/run-a-10k.md");
  });
});

describe("timelineMonths", () => {
  it("returns an empty array for no lines", () => {
    expect(timelineMonths([], 0)).toEqual([]);
  });

  it("groups lines by month, newest month first, in the order they came", () => {
    const months = timelineMonths(LINES, 1);
    expect(months.map((m) => [m.month, m.label, m.lines.map((l) => l.text)])).toEqual([
      ["2026-12", "December 2026", ["Sam is now vegetarian."]],
      [
        "2026-11",
        "November 2026",
        ["New address: 41 Grace St.", "Wants a small party.", "Likes the Raptors."],
      ],
    ]);
  });

  it.each([
    ["only the lines the count covers", 1, [true, false, false, false]],
    ["no line when the count is 0", 0, [false, false, false, false]],
  ])("marks as new %s", (_name, after, marks) => {
    const lines = timelineMonths(LINES, after).flatMap((m) => m.lines);
    expect(lines.map((l) => l.isNew)).toEqual(marks);
  });
});

describe("lineTitle", () => {
  it.each([
    ["Likes tea, not coffee.", "Likes tea, not coffee."],
    ["feeling · Rested at last", "Rested at last"],
    ["Sam is now vegetarian. · by sample-model:7b", "Sam is now vegetarian."],
    ["Talked to [Lena](lena.md) · from [Letter](../sources/letter.md)", "Talked to Lena"],
    ["Done: Buy Sam a gift", "Done: Buy Sam a gift"],
  ])("shows the words of %s", (text, title) => {
    expect(lineTitle(text)).toBe(title);
  });
});
