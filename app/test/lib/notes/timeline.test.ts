import { describe, expect, it } from "vitest";
import type { ChangeLine } from "@/lib/sync/changes-api.ts";
import { timelineMonths } from "@/lib/notes/timeline.ts";
import { timelineHref, segments } from "@/lib/notes/model.ts";

describe("timelineHref", () => {
  it("encodes spaces in the path", () => {
    expect(timelineHref("people/Sam Okafor.md")).toBe("/timeline/people/Sam%20Okafor.md");
  });

  it("returns a simple path unchanged", () => {
    expect(timelineHref("inbox/draft.md")).toBe("/timeline/inbox/draft.md");
  });

  it("encodes slashes in the path", () => {
    expect(timelineHref("goals/run-a-10k.md")).toBe("/timeline/goals/run-a-10k.md");
  });
});

describe("segments", () => {
  it("encodes spaces", () => {
    expect(segments("people/Sam Okafor.md")).toBe("people/Sam%20Okafor.md");
  });
});

describe("timelineMonths", () => {
  it("returns an empty array for no lines", () => {
    expect(timelineMonths([])).toEqual([]);
  });

  it("groups lines by month", () => {
    const lines: ChangeLine[] = [
      { date: "2026-12-09", text: "A", path: "test.md", origin: "you" },
      { date: "2026-11-28", text: "B", path: "test.md", origin: "helper" },
      { date: "2026-11-14", text: "C", path: "test.md", origin: "file" },
    ];
    const result = timelineMonths(lines);
    expect(result).toHaveLength(2);
    expect(result[0]!.month).toBe("2026-12");
    expect(result[0]!.label).toBe("December 2026");
    expect(result[1]!.month).toBe("2026-11");
    expect(result[1]!.label).toBe("November 2026");
  });

  it("marks lines before the first you as new", () => {
    const lines: ChangeLine[] = [
      { date: "2026-11-28", text: "B", path: "test.md", origin: "helper" },
      { date: "2026-11-14", text: "C", path: "test.md", origin: "file" },
      { date: "2026-11-01", text: "A", path: "test.md", origin: "you" },
    ];
    const result = timelineMonths(lines);
    expect(result[0]!.lines[0]!.isNew).toBe(true);
    expect(result[0]!.lines[1]!.isNew).toBe(true);
    expect(result[0]!.lines[2]!.isNew).toBe(false);
  });

  it("marks no lines as new when there is no you line", () => {
    const lines: ChangeLine[] = [
      { date: "2026-11-28", text: "B", path: "test.md", origin: "helper" },
      { date: "2026-11-14", text: "C", path: "test.md", origin: "file" },
    ];
    const result = timelineMonths(lines);
    expect(result[0]!.lines[0]!.isNew).toBe(false);
    expect(result[0]!.lines[1]!.isNew).toBe(false);
  });

  it("keeps lines in order within a month", () => {
    const lines: ChangeLine[] = [
      { date: "2026-11-28", text: "B", path: "test.md", origin: "helper" },
      { date: "2026-11-14", text: "C", path: "test.md", origin: "file" },
      { date: "2026-11-01", text: "A", path: "test.md", origin: "you" },
    ];
    const result = timelineMonths(lines);
    expect(result[0]!.lines.map((l) => l.date)).toEqual(["2026-11-28", "2026-11-14", "2026-11-01"]);
  });
});
