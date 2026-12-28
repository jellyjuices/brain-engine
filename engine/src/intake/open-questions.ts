import { closedLine, NOTES_HEADING, type OpenLine, openLinesIn, sectionRange } from "../../shared/line/index.ts";
import { loadAll, readNote, writeNote } from "../core/files.ts";
import { changeFiles } from "../core/log.ts";
import { DIRS, folderOf, type Note, titleOf, today } from "../core/notes.ts";
import { findNote } from "../reports/find.ts";
import { addNoteLine } from "../todos/todos.ts";
import { LENSES, lensPath, lensPrivacy } from "./lenses.ts";
import { subjectsIn } from "./named-subjects.ts";
import { readSession, record, writeSession } from "./session.ts";

export interface OpenQuestion {
  question: string;
  date: string;
  subject: string;
  path: string;
}

export interface AnswerInput {
  note: string;
  question: string;
  answer?: string;
}

const keyOf = (q: OpenQuestion) => `${q.path}\n${q.question.toLowerCase()}`;

function lensNote(root: string, notes: Note[], lens?: string): Note[] {
  if (!LENSES.some((l) => l.slug === lens) || lensPrivacy(root, lens!) === "skip") return [];
  return notes.filter((n) => n.path === lensPath(lens!));
}

const questionsOf = (n: Note): OpenQuestion[] => openLinesIn(n.body).map((l) => ({ question: l.text, date: l.date, subject: titleOf(n), path: n.path }));

export function askOpenQuestion(root: string, text: string, lens?: string, notes = loadAll(root)): OpenQuestion | undefined {
  const session = readSession(root);
  const subjects = [...new Set([...subjectsIn(notes, text), ...lensNote(root, notes, lens)])];
  const waiting = subjects.flatMap((n) => questionsOf(n).sort((a, b) => a.date.localeCompare(b.date)));
  const next = waiting.find((q) => !session.openAsked.includes(keyOf(q)));
  if (next) writeSession(root, { ...session, openAsked: [...session.openAsked, keyOf(next)] });
  return next;
}

function subjectNote(root: string, query: string): Note {
  const notes = loadAll(root).filter((n) => folderOf(n) !== DIRS.archive && folderOf(n) !== "inbox");
  const note = findNote(notes, query);
  if (!note) throw new Error(`No note matches "${query}".`);
  return note;
}

function matchQuestion(note: Note, words: string): OpenLine {
  const needle = words.trim().toLowerCase();
  const open = openLinesIn(note.body);
  const hits = open.filter((l) => l.text.toLowerCase().includes(needle));
  const hit = open.find((l) => l.text.toLowerCase() === needle) ?? hits[0];
  if (!needle || !hit) throw new Error(`No open question in ${note.path} matches "${words}".`);
  if (hits.length > 1 && hit.text.toLowerCase() !== needle) throw new Error(`${hits.length} open questions in ${note.path} match "${words}". Use more words.`);
  return hit;
}

function closeIn(root: string, path: string, open: OpenLine): void {
  const note = readNote(root, path);
  const lines = note.body.split("\n");
  const [start] = sectionRange(lines, NOTES_HEADING)!;
  lines[lines.indexOf(open.line, start)] = closedLine(open.line, today())!;
  writeNote(root, path, note.meta, lines.join("\n"));
}

export function answerOpenQuestion(root: string, input: AnswerInput): OpenQuestion & { answer?: string } {
  const note = subjectNote(root, input.note);
  const open = matchQuestion(note, input.question);
  const answer = input.answer?.trim();
  changeFiles(root, [note.path], `intake: open question closed in ${note.path}: ${open.text}`, () => {
    closeIn(root, note.path, open);
    if (answer) addNoteLine(root, note.path, answer);
  });
  if (answer) record(root, { kind: "fact", subject: titleOf(note), text: answer, path: note.path });
  return { question: open.text, date: open.date, subject: titleOf(note), path: note.path, ...(answer && { answer }) };
}
