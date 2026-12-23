import { describe, expect, it } from "vitest";
import { inboxRows } from "@/lib/notes/found-rows.ts";
import { byAddedDay } from "@/lib/notes/inbox-days.ts";
import { niceDate } from "@/lib/notes/model.ts";
import { note } from "../../helpers.ts";

const now = "2026-12-04";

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
