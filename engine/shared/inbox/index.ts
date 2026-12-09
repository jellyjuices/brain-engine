import { waitsForSort } from "../groups/journal.ts";
import { splitsByNote } from "../groups/splits.ts";
import type { Group } from "../groups/types.ts";

export interface InboxFacts {
  path: string;
  type?: string;
  sorted?: unknown;
  status?: string;
  asks?: unknown;
}

export interface JournalToSort<N> {
  note: N;
  group?: Group;
}

export interface ToSort<N> {
  captures: N[];
  journals: JournalToSort<N>[];
  answers: Group[];
  resourceSplits: JournalToSort<N>[];
  resources: Group[];
}

export interface GroupsView {
  groups: readonly Group[];
  helperOn: boolean;
}

const ARCHIVE = ".archive/";

function isLiveFacts(n: InboxFacts): boolean {
  return !n.path.startsWith(ARCHIVE) && n.status !== "deprecated";
}

export function isCapture(n: InboxFacts): boolean {
  return isLiveFacts(n) && n.path.startsWith("inbox/");
}

function groupShown(g: Group | undefined, hidden: ReadonlySet<string>): boolean {
  if (!g) return true;
  if (hidden.has(g.id)) return false;
  return g.state !== "ready" || !!g.items?.length || !!g.care;
}

function isResourceSplit(n: InboxFacts): boolean {
  return (
    isLiveFacts(n) &&
    n.path.startsWith("resources/") &&
    Array.isArray(n.asks) &&
    n.asks.includes("split")
  );
}

export function toSort<N>(
  notes: readonly N[],
  facts: (n: N) => InboxFacts,
  view: GroupsView | null,
  hidden: ReadonlySet<string> = new Set(),
): ToSort<N> {
  const groups = view?.groups ?? [];
  const helperOn = !!view?.helperOn;
  const splits = splitsByNote([...groups]);
  const captures = notes.filter((n) => isCapture(facts(n)));
  const shownWith = (waits: (f: InboxFacts) => boolean): JournalToSort<N>[] =>
    notes
      .filter((n) => {
        const f = facts(n);
        return waits(f) && !hidden.has(f.path);
      })
      .map((note) => ({ note, group: splits.get(facts(note).path) }))
      .filter((j) => groupShown(j.group, hidden));
  const journals = shownWith((f) => isLiveFacts(f) && waitsForSort(f));
  const resourceSplits = shownWith(isResourceSplit);
  const live = groups.filter((g) => (helperOn || g.state === "ready") && groupShown(g, hidden));
  return {
    captures,
    journals,
    answers: live.filter((g) => g.kind === "intake_summary" && g.source.line !== undefined),
    resourceSplits,
    resources: live.filter((g) => g.kind === "enrich"),
  };
}

function foundCount(t: ToSort<unknown>): number {
  return t.journals.length + t.resourceSplits.length + t.answers.length + t.resources.length;
}

export function toSortCount(t: ToSort<unknown>): number {
  return t.captures.length + foundCount(t);
}
