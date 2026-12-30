import { posix } from "node:path";
import { statSync } from "node:fs";
import { join } from "node:path";
import {
  appendToSection,
  closedLine,
  fieldsOf,
  formatTodoLine,
  LOOPS_HEADING,
  NOTES_HEADING,
  parseOpenLine,
  parseTodoLine,
  sectionRange,
  SEP,
  updateTodo,
} from "../../shared/line/index.ts";
import { loadAll, readNote, writeNote } from "../core/files.ts";
import { changeFiles, readLog } from "../core/log.ts";
import { folderOf, LOG_FILE, today, type Note, titleOf, typeOf } from "../core/notes.ts";
import { LEARNED_FILE, learnMove } from "../sort/learned.ts";
import type { Draft } from "./actions.ts";
import type { SortedLine, SortedSubject } from "../interface/api-types-sorted.ts";

type Filed = { path: string; line: string };
const filedCache = new Map<string, { key: string; filed: Filed[] }>();

const NOTE_LINE = /^- (\d{4}-\d{2}-\d{2}) · (.+)$/u;
const FILED_BY = /^(added to |sorted |moved to )/;
const LINK_TARGET = /\]\(([^)\s]+)\)/g;
const HEADS = new Set(["feeling", "open"]);

function describeLine(line: string): SortedLine | null {
  const todo = parseTodoLine(line);
  if (todo) return { line, text: todo.text, kind: "to-do", check: !!fieldsOf(todo).check };
  const match = line.match(NOTE_LINE);
  if (!match) return null;
  const parts = match[2].split(SEP).map((p) => p.trim());
  const feeling = parts[0] === "feeling";
  const at = HEADS.has(parts[0]) ? 1 : 0;
  const text = parts[at] ?? "";
  return {
    line,
    text,
    kind: feeling ? "feeling" : "fact",
    check: parts.slice(at + 1).includes("check"),
  };
}

function filedLines(root: string): Filed[] {
  const stat = statSync(join(root, LOG_FILE), { throwIfNoEntry: false });
  const key = stat ? `${stat.size}:${stat.mtimeMs}` : "none";
  const hit = filedCache.get(root);
  if (hit?.key === key) return hit.filed;
  const filed = readFiled(root);
  filedCache.set(root, { key, filed });
  return filed;
}

type LogEntry = ReturnType<typeof readLog>[number];
type UndoStep = NonNullable<LogEntry["undo"]>[number];

function filedSteps(entries: LogEntry[]): UndoStep[] {
  const undone = new Set(entries.flatMap((e) => (e.undoes ? [e.undoes] : [])));
  const kept = entries.filter((e) => e.undo && FILED_BY.test(e.msg) && !(e.id && undone.has(e.id)));
  return kept
    .flatMap((e) => e.undo!)
    .filter((s) => s.file !== "gone" && !s.path.startsWith("inbox/"));
}

function readFiled(root: string): Filed[] {
  const seen = new Set<string>();
  const out: Filed[] = [];
  for (const step of filedSteps(readLog(root))) {
    for (const line of step.added.filter((l) => describeLine(l))) {
      const key = `${step.path}\n${line}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ path: step.path, line });
    }
  }
  return out;
}

export function sortedLines(root: string): SortedSubject[] {
  const notes = new Map(loadAll(root).map((n) => [n.path, n]));
  const bySubject = new Map<string, SortedSubject>();
  for (const f of filedLines(root)) {
    const note = notes.get(f.path);
    if (
      !note ||
      folderOf(note) === "inbox" ||
      typeOf(note) === "Capture" ||
      !note.body.split("\n").includes(f.line)
    )
      continue;
    const subject = bySubject.get(f.path) ?? { path: f.path, title: titleOf(note), lines: [] };
    subject.lines.push(describeLine(f.line)!);
    bySubject.set(f.path, subject);
  }
  return [...bySubject.values()].sort((a, b) => a.title.localeCompare(b.title));
}

function rebased(line: string, from: string, into: string): string {
  return line.replace(LINK_TARGET, (all, target: string) => {
    if (/^([a-z]+:|#|\/)/i.test(target)) return all;
    const abs = posix.join(posix.dirname(from), target);
    return `](${posix.relative(posix.dirname(into), abs)})`;
  });
}

function checked(line: string): string {
  const todo = parseTodoLine(line);
  if (todo) return formatTodoLine(updateTodo(todo, { check: undefined }));
  const match = line.match(NOTE_LINE)!;
  const parts = match[2].split(SEP).map((p) => p.trim());
  const at = HEADS.has(parts[0]) ? 2 : 1;
  return `- ${match[1]}${SEP}${[...parts.slice(0, at), ...parts.slice(at).filter((p) => p !== "check")].join(SEP)}`;
}

function removeLine(note: Note, line: string, range?: [number, number]): string {
  const lines = note.body.split("\n");
  const [from, to] = range ?? [0, lines.length];
  const at = lines.indexOf(line, from);
  if (at === -1 || at >= to) throw new Error(`That line is not in ${note.path}.`);
  lines.splice(at, 1);
  return lines.join("\n");
}

interface LineMove {
  edited?: string;
  range?: [number, number];
  tag?: string;
  made?: Draft;
}

export function moveLine(
  root: string,
  from: string,
  line: string,
  into: string,
  { edited = line, range, tag, made }: LineMove = {},
): { line: string; into: string } {
  if (from === into) throw new Error("That line is in that subject already.");
  const info = describeLine(edited);
  if (!info) throw new Error("That is not a to-do or a note line.");
  const source = readNote(root, from);
  const target = made?.rel === into ? made : readNote(root, into);
  const body = removeLine(source, line, range);
  const moved = rebased(checked(edited), from, into);
  const heading = info.kind === "to-do" ? LOOPS_HEADING : NOTES_HEADING;
  const msg = `moved to ${into}: ${info.text}${tag ? ` ${tag}` : ""}`;
  changeFiles(root, [from, into, LEARNED_FILE], msg, () => {
    writeNote(root, from, source.meta, body);
    writeNote(root, into, target.meta, appendToSection(target.body, heading, moved));
    learnMove(root, info.text, into);
  });
  return { line: moved, into };
}

export function deleteLine(
  root: string,
  path: string,
  line: string,
): { line: string; path: string } {
  const info = describeLine(line);
  if (!info) throw new Error("That is not a to-do or a note line.");
  if (info.kind === "to-do") throw new Error("Use delete_todo for a to-do.");
  const note = readNote(root, path);
  if (folderOf(note) === "inbox" || typeOf(note) === "Capture")
    throw new Error("That line is not in a filed note.");
  const body = removeLine(note, line);
  changeFiles(root, [path], `deleted from ${path}: ${info.text}`, () =>
    writeNote(root, path, note.meta, body),
  );
  return { line, path };
}

export function closeQuestion(
  root: string,
  path: string,
  line: string,
): { line: string; path: string } {
  const parsed = parseOpenLine(line);
  if (!parsed) throw new Error("That is not an open question.");
  const note = readNote(root, path);
  const lines = note.body.split("\n");
  const range = sectionRange(lines, NOTES_HEADING);
  if (!range) throw new Error(`That line is not in ${path}.`);
  const at = lines.indexOf(line, range[0] + 1);
  if (at === -1 || at >= range[1]) throw new Error(`That line is not in ${path}.`);
  const closed = closedLine(line, today())!;
  lines[at] = closed;
  changeFiles(root, [path], `closed in ${path}: ${parsed.text}`, () =>
    writeNote(root, path, note.meta, lines.join("\n")),
  );
  return { line: closed, path };
}
