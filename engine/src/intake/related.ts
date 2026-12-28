import { subjectsNamed } from "../capture/file.ts";
import { typedMentions } from "../capture/typed.ts";
import { needsCare } from "../../shared/care/index.ts";
import { sortWords } from "../../shared/sort/index.ts";
import { loadAll, readNote } from "../core/files.ts";
import { type Note, titleOf, today, typeOf } from "../core/notes.ts";
import { type LensLine, lensLines } from "./lens-lines.ts";
import { LENSES, lensPath, lensPrivacy, needLens } from "./lenses.ts";
import { addMonths, lookedThisYear, type LookBackState, stateIn } from "./look-back-state.ts";
import { lookBackTurn, type LookBackTurn } from "./session.ts";
import { LINKABLE } from "./subjects.ts";

const MIN_AGE = 6;

export interface KnownLine extends LensLine {
  state: LookBackState;
}

export interface OldLine {
  id: string;
  lens: string;
  date: string;
  text: string;
  quote?: string;
  looked?: string;
  held?: number;
  settled?: boolean;
}

export interface RelatedLine extends OldLine {
  subjects?: string[];
}

export interface Related {
  lookBack: LookBackTurn;
  lines: RelatedLine[];
  more: number;
}

export interface RelatedOptions {
  asked?: boolean;
  hard?: boolean;
  limit?: number;
  now?: string;
}

const isHard = (line: LensLine, state: LookBackState) => state.hard || needsCare(line.text, line.quote);

function linesOf(root: string, slug: string, hard: boolean): KnownLine[] {
  const lines = lensLines(root, slug).filter((l) => l.answer !== "held");
  if (!lines.length) return [];
  const { meta } = readNote(root, lensPath(slug));
  return lines.map((l) => ({ ...l, state: stateIn(meta, l.id) })).filter((l) => hard || !isHard(l, l.state));
}

export function knownLines(root: string, opts: { hard?: boolean } = {}): KnownLine[] {
  return LENSES.filter((l) => l.slug !== "profile" && lensPrivacy(root, l.slug) !== "skip").flatMap((l) => linesOf(root, l.slug, Boolean(opts.hard)));
}

export function oldLine(l: KnownLine): OldLine {
  const { id, lens, date, text, quote, state } = l;
  return { id, lens, date, text, ...(quote && { quote }), ...(state.looked && { looked: state.looked }), ...(state.held && { held: state.held }), ...(state.settled && { settled: true }) };
}

export function subjectsIn(notes: Note[], text: string): Note[] {
  const named = [...typedMentions(notes, text).map((m) => m.note), ...subjectsNamed(notes, text)];
  return [...new Set(named)].filter((n) => LINKABLE.includes(typeOf(n) ?? ""));
}

function sharedSubjects(subjects: Note[], line: LensLine): string[] {
  const named = new Set(subjectsNamed(subjects, line.text).map((n) => n.path));
  return subjects.filter((n) => named.has(n.path) || line.links.includes(n.path)).map((n) => titleOf(n));
}

function wordScore(words: Set<string>, line: LensLine): number {
  return new Set(sortWords(line.text).filter((w) => words.has(w))).size;
}

const closest = (a: RelatedLine & { score: number }, b: RelatedLine & { score: number }) =>
  (b.subjects?.length ?? 0) - (a.subjects?.length ?? 0) || b.score - a.score || b.date.localeCompare(a.date);

export function relatedLines(root: string, slug: string, answer: string, opts: RelatedOptions = {}): Related {
  needLens(slug);
  if (!answer.trim()) throw new Error("Give the owner's new answer.");
  const now = opts.now ?? today();
  const subjects = subjectsIn(loadAll(root), answer);
  const words = new Set(sortWords(answer));
  const found = knownLines(root, opts)
    .filter((l) => l.date <= addMonths(now, -MIN_AGE) && (opts.asked || !lookedThisYear(l.state, now)))
    .map((l) => ({ line: l, subjects: sharedSubjects(subjects, l) }))
    .filter((x) => x.line.lens === slug || x.subjects.length)
    .map((x) => ({ ...oldLine(x.line), ...(x.subjects.length && { subjects: x.subjects }), score: wordScore(words, x.line) }))
    .sort(closest)
    .map(({ score: _score, ...l }) => l);
  const lines = found.slice(0, opts.limit ?? found.length);
  return { lookBack: opts.asked ? { ok: true } : lookBackTurn(root, now), lines, more: found.length - lines.length };
}
