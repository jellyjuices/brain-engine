import { unlinkSync } from "node:fs";
import { join, posix } from "node:path";
import { dump, type Note, str, titleOf, today, typeOf } from "../core/notes.ts";
import type { Draft } from "./actions.ts";
import { namesOf as sharedNamesOf, subjectsNamed as sharedSubjectsNamed } from "../../shared/sort/index.ts";
import { sortSubjects, toSortSubject } from "../sort/guess.ts";
import { readNote, writeAtomic } from "../core/files.ts";
import { changeFiles } from "../core/log.ts";
import { addLoop, addNoteLine } from "../todos/todos.ts";
import { isPriority, splitPriorityToken, type Priority, SEP } from "../../shared/line/index.ts";
import { captureText, suggestTarget } from "../todos/absorb.ts";
import { change } from "../todos/undo.ts";
import { parseWhen } from "../todos/when-words.ts";
import { typedDue, typedPeople } from "./typed.ts";

export type When = { kind: "today" | "date" | "someday" | "waiting" | "note"; due?: string };

export const namesOf = (n: Note): string[] => sharedNamesOf(toSortSubject(n));

export function subjectsNamed(notes: Note[], text: string): Note[] {
  const byPath = new Map(notes.map((n) => [n.path, n]));
  return sharedSubjectsNamed(sortSubjects(notes), text).map((s) => byPath.get(s.path)!);
}

const isPerson = (n: Note) => typeOf(n) === "Person";

const namesAPerson = (notes: Note[], text: string) => subjectsNamed(notes, text).some(isPerson);

export function bestHome(notes: Note[], text: string, area?: string): { into?: string; reason: string } {
  const hit = subjectsNamed(notes, text).find((n) => !isPerson(n));
  if (hit) return { into: hit.path, reason: `names ${titleOf(hit)}` };
  const fake: Note = { path: "inbox/x.md", meta: { type: "Capture", ...(area && { area }) }, body: text, mtime: 0, links: [] };
  return suggestTarget(notes, fake);
}

export function whenFrom(word: string, now = today()): When | undefined {
  const w = word.trim().toLowerCase();
  if (w === "note") return { kind: "note" };
  try {
    const when = parseWhen(w, now);
    return { kind: (when.outcome ?? (w === "today" ? "today" : "date")) as When["kind"], due: when.due };
  } catch {
    return undefined;
  }
}

export function splitPrefix(input: string, now = today()): { when?: When; text: string } {
  const match = input.match(/^\s*([\p{L}\d-]+):\s*(.+)$/su);
  const when = match ? whenFrom(match[1], now) : undefined;
  return when ? { when, text: match![2].trim() } : { text: input.trim() };
}

export function noteLink(into: string, source: Note): string { return `[${titleOf(source).replace(/[[\]]/g, "")}](${posix.relative(posix.dirname(into), source.path)})`; }

const linkFrom = (from: string, to: Note) => `[${titleOf(to).split(",")[0]}](${posix.relative(posix.dirname(from), to.path)})`;

export interface FileOpts {
  with?: string[];
  re?: string[];
  date?: string;
  about?: string;
  feeling?: boolean;
  from?: string;
  toward?: string;
  check?: boolean;
  done?: boolean;
  priority?: Priority;
}

function noteLine(text: string, about: string | undefined, w: string[], re: string[], opts: FileOpts): string {
  const parts = [opts.feeling && "feeling", text, about && `about ${about}`, ...w.map((v) => `with ${v}`), ...re.map((v) => `re ${v}`), opts.check && "check", opts.from && `from ${opts.from}`];
  return parts.filter(Boolean).join(SEP);
}

function towardLinks(byPath: Map<string, Note>, into: string, path: string | undefined): string[] {
  const goal = path && path !== into ? byPath.get(path) : undefined;
  return goal && typeOf(goal) === "Goal" ? [noteLink(into, goal)] : [];
}

function loopExtras(about: string | undefined, w: string[], re: string[], toward: string[], opts: FileOpts) {
  return { ...(w.length && { with: w }), ...(re.length && { re }), ...(toward.length && { toward }), ...(about && { about }), ...(opts.check && { check: true }), ...(opts.from && { from: opts.from }), ...(opts.priority && { priority: opts.priority }), ...(opts.done && { done: true, doneAt: today() }) };
}

export function fileInto(root: string, notes: Note[], into: string, sent: string, when: When, sentOpts: FileOpts = {}): string {
  const { text, priority } = splitPriorityToken(sent);
  const opts = { ...sentOpts, priority: sentOpts.priority ?? priority };
  const about = opts.about?.trim() || undefined;
  const byPath = new Map(notes.map((n) => [n.path, n]));
  const links = (paths: string[] = []) => paths.filter((p) => p !== into && byPath.has(p)).map((p) => linkFrom(into, byPath.get(p)!));
  const typedWith = when.kind === "note" ? [] : typedPeople(notes, text).filter((p) => !opts.re?.includes(p));
  const [w, re] = [links([...new Set([...(opts.with ?? []), ...typedWith])]), links(opts.re)];
  if (when.kind === "note") {
    addNoteLine(root, into, noteLine(text, about, w, re, opts), opts.date ?? today());
    return "note";
  }
  const outcome = when.kind === "date" ? undefined : when.kind;
  const undated = when.kind === "someday" || when.kind === "waiting";
  const due = undated ? undefined : when.due ?? (when.kind === "date" ? typedDue(text, today()) : undefined);
  addLoop(root, into, { text, due, outcome, ...loopExtras(about, w, re, towardLinks(byPath, into, opts.toward), opts) });
  return "to-do";
}

export const BIT_KINDS = ["to-do", "fact", "feeling", "decision"] as const;

export interface SortBit {
  into: string;
  when: When;
  text?: string;
  with?: string[];
  re?: string[];
  kind?: (typeof BIT_KINDS)[number];
  about?: string;
  done?: boolean;
  happened?: string;
}

function priorityOf(cap: Note): Priority | undefined {
  const value = String(cap.meta.priority ?? "");
  return isPriority(value) ? value : undefined;
}

type Kept = Pick<FileOpts, "date" | "priority" | "from" | "toward">;

function fileBit(root: string, notes: Note[], b: SortBit, text: string, kept: Kept): void {
  fileInto(root, notes, b.into, text, b.when, { ...kept, with: b.with, re: b.re, about: b.about, feeling: b.kind === "feeling", done: b.done });
  const happened = b.done && b.happened?.trim();
  if (happened) addNoteLine(root, b.into, `${text}${SEP}${happened}`, today());
}

export function sortBits(root: string, notes: Note[], capturePath: string, bits: SortBit[], made?: Draft): { into: string[]; deleted: string } {
  const cap = readNote(root, capturePath);
  if (typeOf(cap) !== "Capture") throw new Error(`${capturePath} is not a capture.`);
  if (!bits.length) throw new Error("Say where the capture goes.");
  const date = String(cap.meta.created ?? today()).slice(0, 10);
  const into = [...new Set(bits.map((b) => b.into))];
  changeFiles(root, [...into, capturePath], `sorted ${capturePath} into ${into.join(", ")}`, () => {
    if (made) writeAtomic(join(root, made.rel), dump(made.meta, made.body));
    const asked = typeof cap.meta.day === "string" ? cap.meta.day : undefined;
    const fromNote = typeof cap.meta.from === "string" ? notes.find((n) => n.path === cap.meta.from) : undefined;
    for (const b of bits) {
      const dated = asked && b.when.kind === "date" ? { ...b, when: { ...b.when, due: asked } } : b;
      const from = fromNote ? noteLink(b.into, fromNote) : undefined;
      fileBit(root, notes, dated, b.text?.trim() || captureText(cap), { date, priority: priorityOf(cap), from, toward: str(cap.meta.toward) });
    }
    unlinkSync(join(root, capturePath));
  });
  return { into, deleted: capturePath };
}

export function sortCapture(root: string, notes: Note[], capturePath: string, into: string, when: When, opts: { with?: string[] } = {}): { into: string; deleted: string } {
  return { into, deleted: sortBits(root, notes, capturePath, [{ into, when, with: opts.with }]).deleted };
}

export function smartAdd(root: string, notes: Note[], input: string): { filed: true; into: string; as: string; text: string } | { filed: false; guess?: string; text: string } {
  const { when, text } = splitPrefix(input);
  const hits = subjectsNamed(notes, text);
  if (!when || !hits.length || (hits.some(isPerson) && when.kind !== "note")) return { filed: false, guess: bestHome(notes, text).into, text };
  const into = hits[0].path;
  const re = hits.filter((n) => n.path !== into).map((n) => n.path);
  let as = "";
  change(root, into, `added to ${into}: ${text}`, () => { as = fileInto(root, notes, into, text, when, { re }); });
  return { filed: true, into, as, text };
}
