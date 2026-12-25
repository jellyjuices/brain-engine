import { describe, expect, it } from "vitest";
import { inboxRows } from "@/lib/notes/found-rows.ts";
import { niceDate } from "@/lib/notes/model.ts";
import { addedDay, inboxDayLabel, byAddedDay } from "@/lib/notes/inbox-days.ts";
import type { InboxRow } from "@/lib/notes/found-rows.ts";
import { capture } from "../../found-helpers.ts";
import { note } from "../../helpers.ts";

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

function added(name: string, created: unknown, modified = now) {
  return note(`inbox/${name}.md`, name, {
    type: "Capture",
    modified,
    meta: { type: "Capture", created },
  });
}

function days(...notes: ReturnType<typeof added>[]) {
  return byAddedDay(inboxRows(notes, []), now).map((d) => [d.label, d.rows.map((r) => r.key)]);
}

describe("the day an Inbox item sits under", () => {
  it("is the day of the add, not the day the file changed", () => {
    const old = added("old", "2026-11-05T09:30");
    const fresh = added("fresh", "2026-12-04T08:00");

    expect(days(old, fresh)).toEqual([
      ["Today", [fresh.path]],
      [niceDate("2026-11-05"), [old.path]],
    ]);
  });

  it("puts the newest add first within a day, also after an edit", () => {
    const early = added("a-early", "2026-12-04T08:00");
    const late = added("b-late", "2026-12-04T17:00");

    expect(days(early, late)).toEqual([["Today", [late.path, early.path]]]);
  });

  it.each([undefined, "", "soon", "2026-13-40T10:00", 20261105])(
    "is the file day when created is %j",
    (created) => {
      const item = added("odd", created, "2026-11-05");

      expect(days(item)).toEqual([[niceDate("2026-11-05"), [item.path]]]);
    },
  );

  it("is never after the file day, for an add stamped past midnight in another time zone", () => {
    const evening = added("evening", "2026-12-05T01:00");

    expect(days(evening)).toEqual([["Today", [evening.path]]]);
  });
});
