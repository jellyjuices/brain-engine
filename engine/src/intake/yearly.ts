import { today } from "../core/notes.ts";
import { LENSES, lensPrivacy, needLens } from "./lenses.ts";
import { isYearlyDue } from "./look-back-state.ts";
import { type KnownLine, knownLines, type OldLine, oldLine } from "./related.ts";
import { listThreads } from "./threads.ts";

export interface LookBackThread {
  question: string;
  lens: string;
  created?: string;
  line?: OldLine;
}

export interface LookBackLens {
  lens: string;
  title: string;
  lines: OldLine[];
}

export interface YearlyLookBack {
  threads: LookBackThread[];
  lenses: LookBackLens[];
  more: number;
}

export interface YearlyOptions {
  lens?: string;
  limit?: number;
  now?: string;
}

const dueLines = (root: string, now: string) => knownLines(root).filter((l) => isYearlyDue(l, l.state, now));

export const yearlyReady = (root: string, now = today()): boolean => dueLines(root, now).length > 0;

function threadsToWalk(root: string, lens?: string): LookBackThread[] {
  const known = new Map(knownLines(root, { hard: true }).map((l) => [l.id, l]));
  return listThreads(root, { status: "open", lens })
    .filter((t) => t.revisits && lensPrivacy(root, t.lens) !== "skip")
    .map((t) => {
      const line = known.get(t.revisits!);
      return { question: t.question, lens: t.lens, created: t.created, ...(line && { line: oldLine(line) }) };
    });
}

const byLens = (lines: KnownLine[]): LookBackLens[] =>
  LENSES.map((l) => ({ lens: l.slug, title: l.title, lines: lines.filter((x) => x.lens === l.slug).map(oldLine) })).filter((l) => l.lines.length);

export function yearlyLookBack(root: string, opts: YearlyOptions = {}): YearlyLookBack {
  if (opts.lens) needLens(opts.lens);
  const threads = threadsToWalk(root, opts.lens);
  const waiting = new Set(threads.map((t) => t.line?.id));
  const due = dueLines(root, opts.now ?? today()).filter((l) => (!opts.lens || l.lens === opts.lens) && !waiting.has(l.id));
  const limit = opts.limit ?? threads.length + due.length;
  const shownThreads = threads.slice(0, limit);
  const shownLines = due.slice(0, limit - shownThreads.length);
  return { threads: shownThreads, lenses: byLens(shownLines), more: threads.length + due.length - shownThreads.length - shownLines.length };
}
