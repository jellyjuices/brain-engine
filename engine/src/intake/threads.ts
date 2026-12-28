import { existsSync } from "node:fs";
import { join } from "node:path";
import { type Note, type Summary, today } from "../core/notes.ts";
import { readNote, writeNote } from "../core/files.ts";
import { log } from "../core/log.ts";
import { byToken } from "../helper/mark.ts";
import { needLensLine } from "./lens-lines.ts";
import { ensureLens, LENSES, lensPath, lensPrivacy, needLens, PRIVACY, THREAD_STATUS, THREADS_HEADING, type ThreadStatus } from "./lenses.ts";
import { lookBackTurn } from "./session.ts";

const TSEP = " · ";

export interface ThreadInput {
  question: string;
  lens: string;
  depth?: number;
  star?: boolean;
  by?: string;
  area?: string;
  from?: string;
  privacy?: string;
  revisits?: string;
}

export interface ThreadSummary extends Summary {
  question: string;
  lens: string;
  depth: number;
  starred: boolean;
  created?: string;
  from?: string;
  revisits?: string;
}

const REVISITS = /^revisits ([a-z]+-[0-9a-f]{8})$/;

function threadRange(lines: string[]): [number, number] | null {
  const headingIndex = lines.findIndex((l) => l.trim() === THREADS_HEADING);
  if (headingIndex === -1) return null;
  let end = lines.length;
  for (let i = headingIndex + 1; i < lines.length; i++) if (/^# /.test(lines[i])) { end = i; break; }
  return [headingIndex + 1, end];
}

function parseThreadLine(line: string, lens: string): Omit<ThreadSummary, "path" | "modified" | "tags" | "type" | "title" | "description"> | null {
  const match = line.match(/^- \[( |x|X)\] (.+)$/);
  if (!match) return null;
  const [question, ...tokens] = match[2].split(TSEP);
  let status: string = match[1] === " " ? "open" : "closed";
  let starred = false, depth = 1, created: string | undefined;
  for (const t of tokens.map((x) => x.trim())) {
    if (t === "★") starred = true;
    else if (/^depth \d+$/.test(t)) depth = Number(t.slice(6));
    else if (/^\d{4}-\d{2}-\d{2}$/.test(t)) created = t;
    else if ((THREAD_STATUS as readonly string[]).includes(t)) status = t;
  }
  const revisits = tokens.map((t) => REVISITS.exec(t.trim())?.[1]).find(Boolean);
  return { question: question.trim(), lens, depth, starred, created, status, ...(revisits && { revisits }) };
}

interface ThreadFields {
  question: string;
  status?: string;
  starred?: boolean;
  depth?: number;
  created?: string;
  by?: string;
  revisits?: string;
}

function threadTokens(t: ThreadFields, status: string): string[] {
  const stateToken = status === "open" ? undefined : status;
  return [t.starred && "★", stateToken, (t.depth ?? 1) > 1 && `depth ${t.depth}`, t.revisits && `revisits ${t.revisits}`, t.created, t.by && byToken(t.by)].filter((x): x is string => Boolean(x));
}

function formatThread(t: ThreadFields): string {
  const oneLine = t.question.replace(/\s*\n\s*/g, " ").replaceAll(TSEP, " - ").trim();
  const status = t.status ?? "open";
  return `- [${status === "open" || status === "parked" ? " " : "x"}] ${[oneLine, ...threadTokens(t, status)].join(TSEP)}`;
}

function threadsInLens(root: string, slug: string): { note?: Note; items: (ThreadSummary & { line: number })[] } {
  const rel = lensPath(slug);
  if (!existsSync(join(root, rel))) return { items: [] };
  const note = readNote(root, rel);
  const lines = note.body.split("\n");
  const range = threadRange(lines);
  const items: (ThreadSummary & { line: number })[] = [];
  if (range) {
    for (let i = range[0]; i < range[1]; i++) {
      const thread = parseThreadLine(lines[i], slug);
      if (thread) items.push({ ...thread, line: i, path: rel, type: "Thread", title: thread.question, description: `${slug} · depth ${thread.depth}${thread.starred ? " · ★" : ""}`, tags: [], modified: thread.created ?? today() });
    }
  }
  return { note: note, items };
}

function assertMayAdd(root: string, t: ThreadInput): void {
  needLens(t.lens);
  const privacy = t.privacy ?? lensPrivacy(root, t.lens);
  if (!(PRIVACY as readonly string[]).includes(privacy)) throw new Error(`privacy must be one of: ${PRIVACY.join(", ")}`);
  if (privacy === "skip" || lensPrivacy(root, t.lens) === "skip") throw new Error(`You set the ${t.lens} lens to skip. No thread was saved.`);
}

function withThreadLine(body: string, line: string): string {
  const lines = body.replace(/\s+$/, "").split("\n");
  let range = threadRange(lines);
  if (!range) {
    lines.push("", THREADS_HEADING, "");
    range = [lines.length, lines.length];
  }
  for (let i = range[1] - 1; i >= range[0]; i--) if (/^Run `brain thread list/.test(lines[i])) { lines.splice(i, 1); range[1]--; }
  let at = range[1];
  while (at > range[0] && lines[at - 1].trim() === "") at--;
  lines.splice(at, 0, ...(at === range[0] ? ["", line] : [line]));
  return lines.join("\n");
}

export function addThread(root: string, t: ThreadInput): ThreadSummary {
  const question = t.question.trim().replace(/\s*\n\s*/g, " ");
  if (!question) throw new Error("A thread needs a question.");
  assertMayAdd(root, t);
  const revisits = t.revisits && needLensLine(root, t.revisits).id;
  const rel = ensureLens(root, t.lens, t.by);
  const note = readNote(root, rel);
  const existing = threadsInLens(root, t.lens).items.find((x) => x.question.toLowerCase() === question.toLowerCase());
  if (existing) return existing;
  const line = formatThread({ question, starred: t.star, depth: t.depth ?? 1, created: today(), by: t.by ?? "claude", ...(revisits && { revisits }) });
  writeNote(root, rel, note.meta, withThreadLine(note.body, line));
  log(root, `thread added to ${rel}: ${question}`);
  return threadsInLens(root, t.lens).items.find((x) => x.question === question)!;
}

export function listThreads(root: string, f: { status?: string; lens?: string; area?: string } = {}): ThreadSummary[] {
  return LENSES.filter((l) => !f.lens || l.slug === f.lens)
    .flatMap((l) => threadsInLens(root, l.slug).items)
    .filter((t) => !f.status || t.status === f.status)
    .map(({ line: _line, ...t }) => t)
    .sort(rankThreads);
}

function rankThreads(a: ThreadSummary, b: ThreadSummary): number {
  return Number(b.starred) - Number(a.starred) || a.depth - b.depth || (a.created ?? "").localeCompare(b.created ?? "") || a.question.localeCompare(b.question);
}

export function nextThread(root: string, f: { lens?: string } = {}): ThreadSummary | undefined {
  const open = listThreads(root, { status: "open", lens: f.lens });
  return lookBackTurn(root).ok ? open[0] : open.find((t) => !t.revisits);
}

interface ThreadChange {
  status?: string;
  star?: boolean;
}

export function setLookBackThreads(root: string, id: string, status: ThreadStatus): void {
  for (const lens of LENSES) for (const t of threadsInLens(root, lens.slug).items) if (t.revisits === id && t.status === "open") changeThread(root, t, { status });
}

export function updateThread(root: string, query: string, ch: ThreadChange): ThreadSummary {
  if (ch.status && !(THREAD_STATUS as readonly string[]).includes(ch.status)) throw new Error(`status must be one of: ${THREAD_STATUS.join(", ")}`);
  const needle = query.toLowerCase().trim();
  const all = LENSES.flatMap((l) => threadsInLens(root, l.slug).items);
  const hits = all.filter((t) => t.question.toLowerCase() === needle || t.question.toLowerCase().includes(needle) || t.path.toLowerCase() === needle);
  if (!hits.length) throw new Error(`No thread matches "${query}".`);
  return changeThread(root, hits[0], ch);
}

function changeThread(root: string, hit: ThreadSummary & { line: number }, ch: ThreadChange): ThreadSummary {
  const note = readNote(root, hit.path);
  const lines = note.body.split("\n");
  const next = { ...hit, status: ch.status ?? hit.status, starred: ch.star ?? hit.starred };
  const kept = lines[hit.line].split(TSEP).find((x) => /^by /.test(x.trim()))?.trim().slice(3);
  lines[hit.line] = formatThread({ ...next, by: kept });
  writeNote(root, hit.path, note.meta, lines.join("\n"));
  log(root, `thread "${hit.question}"${ch.status ? ` is ${ch.status}` : ""}${ch.star === true ? " starred" : ch.star === false ? " unstarred" : ""}`);
  const { line: _l, ...rest } = next;
  return rest;
}
