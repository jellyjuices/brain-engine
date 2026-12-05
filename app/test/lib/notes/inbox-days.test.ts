import { describe, expect, it } from "vitest";
import { niceDate } from "@/lib/notes/model.ts";
import { addedDay, inboxDayLabel, byAddedDay } from "@/lib/notes/inbox-days.ts";
import type { InboxRow } from "@/lib/notes/found-rows.ts";
import { capture } from "../../found-helpers.ts";

const now = "2026-12-04";

describe("inboxDayLabel", () => {
  it.each([
    ["2026-12-04", "Today"],
    ["2026-12-03", "Yesterday"],
    ["2026-12-01", "Tuesday"],
    ["2026-11-28", "Saturday"],
  ])("a row added on %s sits under %s", (day, expected) => {
    expect(inboxDayLabel(day, now)).toBe(expected);
  });

  it("a row 7 days old shows the date", () => {
    expect(inboxDayLabel("2026-11-27", now)).toBe(niceDate("2026-11-27"));
  });
});

describe("addedDay", () => {
  it.each([
    [new Date(2026, 11, 4, 0, 5), "2026-12-04"],
    [new Date(2026, 11, 4, 23, 30), "2026-12-04"],
  ])("a full time uses the local day", (date, expected) => {
    expect(addedDay(date.toISOString())).toBe(expected);
  });
});

describe("byAddedDay", () => {
  it("rows group by day, newest first, in order", () => {
    const first = capture("inbox/first.md", "First", "2026-12-04");
    const second = capture("inbox/second.md", "Second", "2026-12-04");
    const third = capture("inbox/third.md", "Third", "2026-11-05");
    const rows: InboxRow[] = [
      { kind: "capture", key: first.path, at: "2026-12-04", note: first },
      { kind: "capture", key: second.path, at: "2026-12-04", note: second },
      { kind: "capture", key: third.path, at: "2026-11-05", note: third },
    ];
    const result = byAddedDay(rows, now).map((d) => [d.label, d.rows.map((r) => r.key)]);
    expect(result).toEqual([
      ["Today", [first.path, second.path]],
      [niceDate("2026-11-05"), [third.path]],
    ]);
  });

  it("rows in wrong order group by day, newest first, each day once", () => {
    const dec4First = capture("inbox/dec4-first.md", "Dec 4 First", "2026-12-04T10:00:00Z");
    const dec5 = capture("inbox/dec5.md", "Dec 5", "2026-12-05");
    const dec4Second = capture("inbox/dec4-second.md", "Dec 4 Second", "2026-12-04T15:00:00Z");
    const rows: InboxRow[] = [
      { kind: "capture", key: dec4First.path, at: "2026-12-04T10:00:00Z", note: dec4First },
      { kind: "capture", key: dec5.path, at: "2026-12-05", note: dec5 },
      { kind: "capture", key: dec4Second.path, at: "2026-12-04T15:00:00Z", note: dec4Second },
    ];
    const result = byAddedDay(rows, now).map((d) => [d.label, d.rows.map((r) => r.key)]);
    expect(result).toEqual([
      [niceDate("2026-12-05"), [dec5.path]],
      ["Today", [dec4First.path, dec4Second.path]],
    ]);
  });
});
