import { splitsByNote, type Group, type GroupItemKind } from "@shared/groups/index.ts";
import { toSort, type InboxFacts, type ToSort } from "@shared/inbox/index.ts";
import type { GroupsSnapshot } from "@/lib/sync/groups.ts";
import type { Counts, Section } from "@/content/found.ts";
import { inboxItems } from "./capture.ts";
import { fileAsks } from "./file-results.ts";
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
  const state = journalState(g, helperOn);
  const at = typeof n.meta.date === "string" ? n.meta.date : n.modified;
  return {
    key: n.path,
    source,
    title: n.title,
    path: n.path,
    at,
    state,
    ...(g && { group: g }),
  };
}

function isResourceSplit(n: StoredNote): boolean {
  return n.path.startsWith("resources/") && isLive(n) && fileAsks(n).includes("split");
}

function splitShown(g: Group | undefined, hidden: ReadonlySet<string>): boolean {
  if (!g) return true;
  if (hidden.has(g.id)) return false;
  return g.state !== "ready" || !!g.items?.length || !!g.care;
}

function resourceRows(
  notes: StoredNote[],
  view: GroupsSnapshot | null,
  hidden: ReadonlySet<string>,
  helperOn: boolean,
): Found[] {
  const splits = splitsByNote(view?.groups ?? []);
  return notes
    .filter((n) => isResourceSplit(n) && !hidden.has(n.path))
    .map((n) => ({ n, g: splits.get(n.path) }))
    .filter(({ g }) => splitShown(g, hidden))
    .map(({ n, g }) => noteRow(n, g, helperOn, "resource"));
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

function noteFacts(n: StoredNote): InboxFacts {
  return { path: n.path, type: n.type, sorted: n.meta.sorted, status: n.status };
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
    ...resourceRows(notes, view, hidden, helperOn),
    ...t.answers.map((g) => groupRow(g, "answer")),
    ...t.resources.map((g) => groupRow(g, "resource")),
  ];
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
