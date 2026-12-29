import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { sectionRange } from "../../shared/line/sections.ts";
import { record, rel as relPath } from "./subjects.ts";
import { linkKnownNames } from "./intake-end.ts";
import { withBy } from "../helper/mark.ts";
import { type Note, nowStamp, titleOf, today } from "../core/notes.ts";
import { loadAll, readNote, writeAtomic, writeNote } from "../core/files.ts";
import { changeFiles } from "../core/log.ts";
import { findNote } from "../reports/find.ts";
import { addNoteLine } from "../todos/todos.ts";
import { ensureLens, lensPath, lensPrivacy, needOpenLens } from "./lenses.ts";
import { lensLines, recordLook } from "./look-back.ts";
import { closeInNote, findQuestion } from "./open-questions.ts";
import { addThread, isKept, matchThread, updateThread, waitingThread } from "./threads.ts";

export interface SaveOptions {
  session?: number;
  by?: string;
  quote?: string;
  raw?: string;
  question?: string;
  link?: boolean;
  facts?: { into: string; text: string }[];
  thread?: string;
  frame?: "work";
  revisits?: string;
  held?: boolean;
  closes?: string;
  keepQuestion?: boolean;
  logMark?: string;
}

export interface SavedFact {
  subject: string;
  path: string;
  text: string;
}

export interface Saved {
  note: Note;
  line: string;
  raw?: string;
  closed?: string;
  answered?: string;
  facts: SavedFact[];
}

const QUOTE_MAX = 120;
const LOG_HEADING = "# Intake log";
const rawPath = (date: string, session?: number) => `sources/intake/${date}${session ? `-session-${session}` : ""}.md`;

function saveRaw(root: string, slug: string, raw: string, opts: { session?: number; question?: string } = {}): string {
  const rel = rawPath(today(), opts.session);
  const full = join(root, rel);
  const head = existsSync(full)
    ? readFileSync(full, "utf8").trimEnd()
    : `# Intake ${today()}${opts.session ? ` session ${opts.session}` : ""}\n\nThe owner's answers, word for word. Written by \`brain intake save --raw\`. Do not edit.`;
  const time = nowStamp().slice(11, 16);
  const parts = [`## ${time} · ${slug}`, ""];
  if (opts.question?.trim()) parts.push(`**Q:** ${opts.question.trim()}`, "");
  parts.push(`**A:** ${raw.trim()}`);
  writeAtomic(full, `${head}\n\n${parts.join("\n")}\n`);
  return rel;
}

function checkedQuote(root: string, slug: string, opts: SaveOptions): string | undefined {
  if (opts.frame !== undefined && opts.frame !== "work") throw new Error("frame must be work.");
  needOpenLens(root, slug);
  const privacy = lensPrivacy(root, slug);
  if (privacy === "skip") throw new Error(`You set the ${slug} lens to skip. Nothing was saved.`);
  if (privacy === "headline" && (opts.raw || opts.quote)) throw new Error(`The ${slug} lens is set to headline: save one short line only, with no quote or raw answer.`);
  const quote = opts.quote?.trim().replace(/^["“]|["”]$/g, "").replace(/\s*\n\s*/g, " ");
  if (quote && quote.length > QUOTE_MAX) throw new Error(`The quote is over ${QUOTE_MAX} characters. Keep only the phrase that matters.`);
  return quote;
}

function factTargets(root: string, facts: SaveOptions["facts"], rawRel: string | undefined): SavedFact[] {
  if (!facts?.length) return [];
  const notes = loadAll(root);
  return facts.map((f) => {
    const note = findNote(notes, f.into);
    if (!note) throw new Error(`No note matches "${f.into}". Nothing was saved.`);
    const link = rawRel ? ` ([raw](${relPath(note.path, rawRel)}))` : "";
    return { subject: titleOf(note), path: note.path, text: `${f.text.trim()}${link}` };
  });
}

function threadFor(root: string, opts: SaveOptions) {
  if (opts.thread) return matchThread(root, opts.thread);
  return opts.question ? waitingThread(root, opts.question) : undefined;
}

function revisitedText(root: string, slug: string, text: string, opts: SaveOptions): string {
  const id = opts.revisits;
  if (id === undefined) return text;
  if (!lensLines(root, slug).some((l) => l.id === id)) throw new Error(`No ${slug} line has the id ${id}.`);
  return `${text.trim()} · revisits ${id} · ${opts.held ? "held" : "changed"}`;
}

function keepAsTalked(root: string, lens: string, question?: string): void {
  if (question && !isKept(root, question)) addThread(root, { question, lens, status: "talked" });
}

export function saveLens(root: string, slug: string, text: string, opts: SaveOptions = {}): Saved {
  const quote = checkedQuote(root, slug, opts);
  text = revisitedText(root, slug, text, opts);
  const rawRel = opts.raw?.trim() ? rawPath(today(), opts.session) : undefined;
  const facts = factTargets(root, opts.facts, rawRel);
  const thread = threadFor(root, opts);
  const question = opts.thread ? thread?.question : opts.question;
  const asked = opts.closes === undefined ? undefined : findQuestion(root, opts.closes);
  const paths = [lensPath(slug), ...(thread ? [thread.path] : []), ...(rawRel ? [rawRel] : []), ...facts.map((f) => f.path), ...(asked ? [asked.path] : [])];
  const msg = `intake: answer saved to ${lensPath(slug)}${rawRel ? ` (raw in ${rawRel})` : ""}${opts.logMark ? ` ${opts.logMark}` : ""}`;
  const written = changeFiles(root, paths, msg, () => {
    const saved = writeLensLine(root, slug, text, quote, { ...opts, question });
    if (thread) updateThread(root, thread.question, { status: "talked" });
    else if (opts.keepQuestion) keepAsTalked(root, slug, question);
    if (opts.revisits !== undefined) recordLook(root, opts.revisits, opts.held === true);
    for (const f of facts) addNoteLine(root, f.path, f.text);
    if (asked) closeInNote(root, asked);
    return saved;
  });
  for (const f of facts) record(root, { kind: "fact", subject: f.subject, text: f.text, path: f.path });
  return { ...written, raw: rawRel, closed: thread?.question, answered: asked?.text, facts };
}

export const saveLensAnswer = (root: string, slug: string, text: string, opts: SaveOptions = {}): Note => saveLens(root, slug, text, opts).note;

function markedLine(text: string, raw: string | undefined, by = "claude"): string {
  return withBy(`- ${text}${raw ? ` ([raw](../${raw}))` : ""}`, by);
}

function addToLog(body: string, heading: string, line: string): string {
  const lines = body.trimEnd().split("\n");
  if (!sectionRange(lines, LOG_HEADING)) lines.push("", LOG_HEADING);
  const [from, to] = sectionRange(lines, LOG_HEADING)!;
  let at = to;
  while (at > from && lines[at - 1].trim() === "") at--;
  const lastH2 = lines.slice(from, at).filter((l) => l.startsWith("## ")).at(-1);
  lines.splice(at, 0, ...(lastH2 === heading ? [line] : ["", heading, "", line]));
  return lines.join("\n");
}

function writeLensLine(root: string, slug: string, text: string, quote: string | undefined, opts: SaveOptions): { note: Note; line: string } {
  const raw = opts.raw?.trim() ? saveRaw(root, slug, opts.raw, { session: opts.session, question: opts.question }) : undefined;
  const rel = ensureLens(root, slug, opts.by);
  const n = readNote(root, rel);
  const heading = `## ${today()}${opts.session ? ` session ${opts.session}` : ""}`;
  const flat = text.trim().replace(/\s*\n\s*/g, " ");
  const linked = opts.link === false ? flat : linkKnownNames(loadAll(root), flat, rel);
  let line = markedLine(linked, raw, opts.by);
  if (opts.frame === "work") {
    line = line.replace(/(\s*\u00b7 by .+)$/, ` · work$1`);
  }
  if (quote) line += `\n  - In their words: "${quote}"`;
  return { note: writeNote(root, rel, n.meta, addToLog(n.body, heading, line)), line };
}

export function intakeBlocks(n: Note): string[] {
  return [...n.body.matchAll(/^## (\d{4}-\d{2}-\d{2}.*)$/gm)].map((m) => m[1]);
}
