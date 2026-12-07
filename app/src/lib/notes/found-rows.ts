import {
  splitsByNote,
  waitsForSort,
  type Group,
  type GroupItemKind,
} from "@shared/groups/index.ts";
import type { GroupsSnapshot } from "@/lib/sync/groups.ts";
import type { Counts, Section } from "@/content/found.ts";
import { inboxItems } from "./capture.ts";
import { isLive, type StoredNote } from "./model.ts";

export const READ_POLL_MS = 5000;

export type FoundState = "reading" | "ready" | "failed" | "waits";

export interface Found {
  key: string;
  source: "journal" | "answer" | "resource";
  title: string;
  path: string;
  at: string;
  state: FoundState;
  group?: Group;
}

export type InboxRow =
  | { kind: "capture"; key: string; at: string; note: StoredNote }
  | { kind: "found"; key: string; at: string; found: Found };

export const SECTIONS: readonly Section[] = ["todo", "note", "goal"];

const SECTION_OF: Record<GroupItemKind, Section> = {
  todo: "todo",
  fact: "note",
  note: "note",
  goal_idea: "goal",
};

export function sectionOf(kind: GroupItemKind): Section {
  return SECTION_OF[kind];
}

export function sectionCounts(items: readonly { kind: GroupItemKind }[]): Counts {
  return SECTIONS.map(
    (s) => [s, items.filter((i) => sectionOf(i.kind) === s).length] as const,
  ).filter(([, n]) => n > 0);
}

export function checkHref(groupId: string): string {
  return `/check/${encodeURIComponent(groupId)}`;
}

function isWaitingJournal(n: StoredNote): boolean {
  return isLive(n) && waitsForSort({ path: n.path, type: n.type, sorted: n.meta.sorted });
}

function stateOf(g: Group): FoundState {
  if (g.state === "ready") return "ready";
  return g.state === "failed" ? "failed" : "reading";
}

function journalState(g: Group | undefined, helperOn: boolean): FoundState {
  if (g?.state === "ready") return "ready";
  if (!helperOn) return "waits";
  return g ? stateOf(g) : "reading";
}

function journalRow(n: StoredNote, g: Group | undefined, helperOn: boolean): Found {
  const state = journalState(g, helperOn);
  const at = typeof n.meta.date === "string" ? n.meta.date : n.modified;
  return {
    key: n.path,
    source: "journal",
    title: n.title,
    path: n.path,
    at,
    state,
    ...(g && { group: g }),
  };
}

function groupRow(g: Group, source: "answer" | "resource"): Found {
  const title = source === "answer" ? (g.source.question ?? g.source.title) : g.source.title;
  return {
    key: g.id,
    source,
    title,
    path: g.source.note,
    at: g.made,
    state: stateOf(g),
    group: g,
  };
}

function shown(row: Found, hidden: ReadonlySet<string>): boolean {
  if (row.group && hidden.has(row.group.id)) return false;
  if (row.source === "journal" && hidden.has(row.path)) return false;
  return !row.group || row.group.state !== "ready" || !!row.group.items?.length || !!row.group.care;
}

export function foundRows(
  notes: StoredNote[],
  view: GroupsSnapshot | null,
  hidden: ReadonlySet<string>,
): Found[] {
  const groups = view?.groups ?? [];
  const helperOn = !!view && view.helper !== "off";
  const splits = splitsByNote(groups);
  const journals = notes
    .filter(isWaitingJournal)
    .map((n) => journalRow(n, splits.get(n.path), helperOn));
  const live = groups.filter((g) => helperOn || g.state === "ready");
  const answers = live
    .filter((g) => g.kind === "intake_summary" && g.source.line !== undefined)
    .map((g) => groupRow(g, "answer"));
  const resources = live.filter((g) => g.kind === "enrich").map((g) => groupRow(g, "resource"));
  return [...journals, ...answers, ...resources].filter((row) => shown(row, hidden));
}

export function inboxRows(notes: StoredNote[], found: Found[]): InboxRow[] {
  const captures = inboxItems(notes).map((note): InboxRow => ({
    kind: "capture",
    key: note.path,
    at: note.modified,
    note,
  }));
  const rows = found.map((f): InboxRow => ({ kind: "found", key: f.key, at: f.at, found: f }));
  return [...captures, ...rows].sort((a, b) => b.at.localeCompare(a.at));
}
