import type { Group, GroupItem } from "@shared/groups/index.ts";
import type { Found, FoundState } from "@/lib/notes/found-rows.ts";
import type { StoredNote } from "@/lib/notes/model.ts";

export const TITLE = "Sleep clinic visit";
export const TODO_TEXT = "Book a sleep clinic follow-up for January";
export const TEXT = `Dr. Moreau went over the two-week sleep log. Most nights I fall asleep after 01:00 and wake at 07:30.

She wants a fixed wake time of 07:00, every day, weekends too. No screens after 23:00. Coffee only before noon.

Book a follow-up for the second week of January. Ask the pharmacy if the magnesium is fine with my other pills.

The clinic sends the full report by email in about a week. Keep the log going until then.`;

export const NOTE: StoredNote = {
  path: "resources/sleep-clinic-visit.md",
  type: "Note",
  title: TITLE,
  description: "",
  tags: ["reference"],
  status: "active",
  modified: "2026-12-08",
  meta: { asks: ["split"] },
  body: TEXT,
  hash: "mock",
};

function item(id: string, kind: GroupItem["kind"], text: string): GroupItem {
  return { id, kind, text, check: true, from: TITLE };
}

export function group(id: string, kind: Group["kind"], state: Group["state"]): Group {
  return {
    id,
    kind,
    source: { note: NOTE.path, title: TITLE },
    state,
    run: 1,
    made: "2026-12-08T09:12:00Z",
    items: [
      item(`${id}-1`, "todo", TODO_TEXT),
      item(`${id}-2`, "todo", "Ask the pharmacy about magnesium"),
      item(`${id}-3`, "note", "Wake at 07:00 every day, weekends too"),
    ],
  };
}

export const SPLIT = group("split-sleep", "split", "ready");
export const ENRICH = group("enrich-sleep", "enrich", "ready");

export function found(state: FoundState, g?: Group): Found {
  return {
    key: `${g?.id ?? "split"}-${state}`,
    source: "resource",
    title: TITLE,
    path: NOTE.path,
    at: SPLIT.made,
    state,
    group: g,
  };
}
