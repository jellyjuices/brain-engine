// @vitest-environment node
import { describe, expect, it } from "vitest";
import { shareToText } from "@/lib/notes/capture.ts";
import { quickChoices } from "@/lib/notes/due.ts";
import { splitWhen } from "@shared/todos/index.ts";

const NOW = "2026-11-05";

describe("the When word before a colon", () => {
  it.each([
    ["today: call Alex", { kind: "today", due: NOW }],
    ["tomorrow: call Alex", { kind: "date", due: "2026-11-06" }],
    ["someday: learn piano", { kind: "someday" }],
    ["waiting: reply from Em", { kind: "waiting" }],
    ["note: GP retires", { kind: "note" }],
    ["mon: plan week", { kind: "date", due: "2026-11-09" }],
    ["thu: again", { kind: "date", due: "2026-11-12" }],
    ["2026-12-01: pay rent", { kind: "date", due: "2026-12-01" }],
    ["tomorrow:call", { kind: "date", due: "2026-11-06" }],
  ])("reads %s", (text, when) => {
    expect(splitWhen(text, NOW).when).toEqual(when);
  });

  it.each([
    "buy milk",
    "2026-02-31: nope",
    "tomorrow:",
    "re: lunch",
    "sunglasses: find them",
    "   ",
  ])("reads %s as plain text", (text) => {
    expect(splitWhen(text, NOW)).toEqual({ text: text.trim() });
  });
});

describe("quick choices", () => {
  it.each([
    ["a Thursday", NOW, "2026-11-06", "2026-11-09"],
    ["a Friday", "2026-11-06", "2026-11-13", "2026-11-09"],
    ["a Monday", "2026-11-09", "2026-11-13", "2026-11-16"],
  ])("on %s, This Friday and Next week are never today", (_, now, friday, monday) => {
    const values = quickChoices(now, ["friday", "nextWeek"]).map((c) => c.value);
    expect(values).toEqual([friday, monday]);
  });
});

describe("share", () => {
  it("joins title, text and url, skipping repeats", () => {
    expect(shareToText(new URLSearchParams({ title: "A", text: "B", url: "https://x.ca" }))).toBe(
      "A\nB\nhttps://x.ca",
    );
    expect(shareToText(new URLSearchParams({ title: "A", text: "A" }))).toBe("A");
  });
});
