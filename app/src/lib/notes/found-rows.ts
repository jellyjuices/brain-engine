import type { Group, GroupItemKind } from "@shared/groups/index.ts";
import { toSort, type InboxFacts, type ToSort } from "@shared/inbox/index.ts";
import type { GroupsSnapshot } from "@/lib/sync/groups.ts";
import type { Counts, Section } from "@/content/found.ts";
import { addedAt, inboxItems } from "./capture.ts";
import { isLocked, shownName, shownTitle, type ShownName } from "./locks.ts";
import type { StoredNote } from "./model.ts";

export const READ_POLL_MS = 5000;

export type FoundState = "reading" | "ready" | "failed" | "waits";

export interface Found extends ShownName {
  key: string;
  source: "journal" | "answer" | "resource";
  path: string;
  at: string;
  state: FoundState;
  group?: Group;
}

export type InboxRow =
  | { kind: "capture"; key: string; at: string; day?: string; note: StoredNote }
  | { kind: "found"; key: string; at: string; found: Found };

export const SECTIONS: readonly Section[] = ["todo", "question", "note", "goal"];

const SECTION_OF: Record<GroupItemKind, Section> = {
  todo: "todo",
  fact: "note",
  note: "note",
  question: "question",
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

function stateOf(g: Group): FoundState {
  if (g.state === "ready") return "ready";
  return g.state === "failed" ? "failed" : "reading";
}

function journalState(g: Group | undefined, helperOn: boolean): FoundState {
  if (g?.state === "ready") return "ready";
  if (!helperOn) return "waits";
  return g ? stateOf(g) : "reading";
}

function noteRow(
  n: StoredNote,
  g: Group | undefined,
  helperOn: boolean,
  source: "journal" | "resource",
): Found {
  const state = journalState(g, helperOn && !isLocked(n));
  const at = typeof n.meta.date === "string" ? n.meta.date : n.modified;
  return {
    key: n.path,
    source,
    ...shownName(n),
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
    title: shownTitle(title),
    path: g.source.note,
    at: g.made,
    state: stateOf(g),
    group: g,
  };
}

function noteFacts(n: StoredNote): InboxFacts {
  return { path: n.path, type: n.type, sorted: n.meta.sorted, status: n.status, asks: n.meta.asks };
}

function toSortOf(
  notes: StoredNote[],
  view: GroupsSnapshot | null,
  hidden: ReadonlySet<string> = new Set(),
): ToSort<StoredNote> {
  const groupsView = view && { groups: view.groups, helperOn: view.helper !== "off" };
  return toSort(notes, noteFacts, groupsView, hidden);
}

export function foundRows(
  notes: StoredNote[],
  view: GroupsSnapshot | null,
  hidden: ReadonlySet<string>,
): Found[] {
  const helperOn = !!view && view.helper !== "off";
  const t = toSortOf(notes, view, hidden);
  return [
    ...t.journals.map((j) => noteRow(j.note, j.group, helperOn, "journal")),
    ...t.resourceSplits.map((j) => noteRow(j.note, j.group, helperOn, "resource")),
    ...t.answers.map((g) => groupRow(g, "answer")),
    ...t.resources.map((g) => groupRow(g, "resource")),
  ];
}

export function inboxRows(notes: StoredNote[], found: Found[]): InboxRow[] {
  const captures = inboxItems(notes).map((note): InboxRow => ({
    kind: "capture",
    key: note.path,
    ...addedAt(note),
    note,
  }));
  const rows = found.map((f): InboxRow => ({ kind: "found", key: f.key, at: f.at, found: f }));
  return [...captures, ...rows].sort((a, b) => b.at.localeCompare(a.at));
}
