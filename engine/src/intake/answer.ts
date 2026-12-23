import { posix } from "node:path";
import { descOf, type Note, titleOf, typeOf } from "../core/notes.ts";
import { loadAll } from "../core/files.ts";
import { logMark, undoIdSince } from "../core/log.ts";
import { type SavedFact, type SaveOptions, saveLens } from "./lens-answers.ts";
import { pickSession } from "./session-number.ts";
import { intakePrompts, LINKABLE, type Prompts, record } from "./subjects.ts";

export interface NamedSubject {
  name: string;
  path: string;
  fact_added: boolean;
  says: string[];
}

export interface AnswerReply {
  path: string;
  session: number;
  line: string;
  raw?: string;
  closed_thread?: string;
  closed_question?: string;
  facts: SavedFact[];
  subjects: NamedSubject[];
  ask?: Prompts["ask"];
  offers: Prompts["offers"];
  undo_id?: string;
  next: string[];
}

const LINK = /\[[^\]]+\]\(([^)]+\.md)\)/g;
const PROSE_MAX = 400;
const NOTE_LINE_MAX = 200;
const LAST_NOTES = 3;

const clip = (s: string, max: number) => (s.length > max ? `${s.slice(0, max).trimEnd()}…` : s);
const noRaw = (s: string) => s.replace(/\s*\(\[raw\]\([^)]*\)\)/g, "");

function says(note: Note): string[] {
  const lines = note.body.split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
  const prose = lines.filter((l) => !l.startsWith("- ") && !l.startsWith("["));
  const dated = lines.filter((l) => /^- \d{4}-\d{2}-\d{2}/.test(l)).slice(-LAST_NOTES);
  const top = clip([descOf(note), ...prose].filter(Boolean).join(" "), PROSE_MAX);
  return [...(top ? [top] : []), ...dated.map((l) => clip(noRaw(l), NOTE_LINE_MAX))];
}

function namedSubjects(notes: Note[], lensRel: string, line: string, facts: SavedFact[]): NamedSubject[] {
  const byPath = new Map(notes.map((n) => [n.path, n]));
  const paths = [...line.matchAll(LINK)].map((m) => posix.normalize(posix.join(posix.dirname(lensRel), m[1])));
  return [...new Set(paths)]
    .map((p) => byPath.get(p))
    .filter((n): n is Note => !!n && LINKABLE.includes(typeOf(n) ?? ""))
    .map((n) => ({ name: titleOf(n), path: n.path, fact_added: facts.some((f) => f.path === n.path), says: says(n) }));
}

function nextSteps(reply: Omit<AnswerReply, "next">): string[] {
  const next: string[] = [];
  for (const s of reply.subjects.filter((x) => !x.fact_added)) {
    next.push(
      `${s.name} is named, and its note got nothing. A fact or a feeling about ${s.name} goes in its note, not the lens: brain intake fact ${s.path} "…". Read "says" first. If the answer and the note disagree, tell the owner both lines and ask which is true now.`,
    );
  }
  if (reply.ask) next.push(`Ask the owner: ${reply.ask.question} Then run brain intake subject "${reply.ask.name}" with their words.`);
  for (const o of reply.offers) next.push(`Ask the owner: ${o.prompt}`);
  return next;
}

export function saveAnswer(root: string, lens: string, text: string, opts: SaveOptions = {}): AnswerReply {
  const session = pickSession(root, opts.session);
  const mark = logMark(root);
  const saved = saveLens(root, lens, text, { ...opts, session });
  const subjects = namedSubjects(loadAll(root), saved.note.path, saved.line, saved.facts);
  for (const s of subjects) record(root, { kind: "named", subject: s.name, text: "", path: s.path });
  const prompts = intakePrompts(root, opts.raw?.trim() || text);
  const reply = {
    path: saved.note.path,
    session,
    line: saved.line,
    raw: saved.raw,
    closed_thread: saved.closed,
    closed_question: saved.answered,
    facts: saved.facts,
    subjects,
    ask: prompts.ask,
    offers: prompts.offers,
    undo_id: undoIdSince(root, mark),
  };
  return { ...reply, next: nextSteps(reply) };
}

export function replyText(r: AnswerReply): string {
  const out = [`Saved to ${r.path}, session ${r.session}.${r.undo_id ? ` Undo id: ${r.undo_id}.` : ""}`, `Line: ${r.line}`];
  if (r.closed_thread) out.push(`Closed thread: ${r.closed_thread}`);
  if (r.closed_question) out.push(`Closed open question: ${r.closed_question}`);
  for (const f of r.facts) out.push(`Fact added to ${f.path}: ${f.text}`);
  for (const s of r.subjects) out.push(`${s.name} (${s.path}) says: ${s.says.join(" | ") || "nothing yet"}`);
  if (r.next.length) out.push("Next:", ...r.next.map((n) => `- ${n}`));
  return out.join("\n");
}
