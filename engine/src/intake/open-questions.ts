import { sectionRange, NOTES_HEADING } from "../../shared/line/sections.ts";
import { closedLine, openLinesIn, parseOpenLine } from "../../shared/line/open.ts";
import { loadAll, readNote, writeNote } from "../core/files.ts";
import { DIRS, folderOf, type Note, titleOf, today } from "../core/notes.ts";
import { lineId } from "./look-back.ts";
import { readSession } from "./subjects.ts";

export const QUESTION_PREFIX = "q-";

export interface OpenQuestion {
  id: string;
  subject: string;
  path: string;
  date: string;
  text: string;
}

const askable = (n: Note) => folderOf(n) !== DIRS.archive && folderOf(n) !== "inbox";

function questionsIn(note: Note): OpenQuestion[] {
  const seen = new Set<string>();
  return openLinesIn(note.body)
    .filter((l) => !l.line.includes(" · hard") && !seen.has(l.text) && !!seen.add(l.text))
    .map((l) => ({
      id: `${QUESTION_PREFIX}${lineId(`${note.path}\n${l.line}`)}`,
      subject: titleOf(note),
      path: note.path,
      date: l.date,
      text: l.text,
    }));
}

export function sessionQuestions(root: string): OpenQuestion[] {
  const talked = new Set(readSession(root).changes.map((c) => c.path));
  return loadAll(root)
    .filter((n) => talked.has(n.path) && askable(n))
    .flatMap(questionsIn);
}

export function findQuestion(root: string, id: string): OpenQuestion {
  const found = loadAll(root)
    .filter(askable)
    .flatMap(questionsIn)
    .find((q) => q.id === id);
  if (found) return found;
  throw new Error(
    "That open question changed or is gone since you read it. Nothing was saved. Run brain intake status --json again.",
  );
}

export function closeInNote(root: string, question: OpenQuestion): void {
  const note = readNote(root, question.path);
  const lines = note.body.split("\n");
  const [from, to] = sectionRange(lines, NOTES_HEADING)!;
  for (let i = from + 1; i < to; i++) {
    if (parseOpenLine(lines[i])?.text === question.text) lines[i] = closedLine(lines[i], today())!;
  }
  writeNote(root, question.path, note.meta, lines.join("\n"));
}
