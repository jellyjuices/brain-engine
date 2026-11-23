import { posix } from "node:path";
import { readNote, writeNote } from "../core/files.ts";
import { changeFiles } from "../core/log.ts";
import { extractLinks, titleOf, today, typeOf, type Note } from "../core/notes.ts";
import { appendToSection, fieldsOf, formatTodoLine, newTodoLine, parseTodoLine, sectionRange, tickTodo, tidyText, updateTodo } from "../../shared/line/index.ts";
import { TARGETS_HEADING } from "../../shared/todos/index.ts";
import { splitRef } from "./reopen.ts";

interface Written {
  path: string;
  line: string;
}

function goalNote(root: string, path: string): Note {
  const note = readNote(root, path);
  if (typeOf(note) !== "Goal") throw new Error(`${path} is not a goal.`);
  return note;
}

function save(root: string, note: Note, msg: string, body: string): void {
  changeFiles(root, [note.path], msg, () => writeNote(root, note.path, note.meta, body));
}

function openLines(lines: string[], text: string, range: [number, number] = [0, lines.length]): number[] {
  return lines.flatMap((line, i) => {
    const todo = i >= range[0] && i < range[1] ? parseTodoLine(line) : null;
    return todo && !todo.done && todo.text === text ? [i] : [];
  });
}

export function crossOff(root: string, goal: string, text: string): Written & { text: string } {
  const note = goalNote(root, goal);
  const lines = note.body.split("\n");
  const range = sectionRange(lines, TARGETS_HEADING);
  const open = range ? openLines(lines, text, range) : [];
  if (open.length > 1) throw new Error(`${open.length} open targets read "${text}". Change the words of one first.`);
  const at = open[0];
  if (at === undefined) throw new Error(`No open target matches "${text}".`);
  lines[at] = formatTodoLine(tickTodo(parseTodoLine(lines[at])!, today()));
  save(root, note, `cross off: ${text} (${goal})`, lines.join("\n"));
  return { path: goal, text, line: `Done: ${text} · undo` };
}

export function addTargets(root: string, goal: string, texts: string[]): Written & { targets: string[] } {
  const note = goalNote(root, goal);
  const targets = texts.map(tidyText).filter(Boolean);
  if (!targets.length) throw new Error("Say the words of each target.");
  const body = targets.reduce((next, text) => appendToSection(next, TARGETS_HEADING, newTodoLine({ text })), note.body);
  save(root, note, `targets: ${targets.join(", ")} (${goal})`, body);
  return { path: goal, targets, line: `Added ${targets.length} to ${titleOf(note)} · undo` };
}

const goalLink = (from: string, goal: Note) => `[${titleOf(goal).replace(/[[\]]/g, "")}](${posix.relative(posix.dirname(from), goal.path)})`;

export function towardGoal(root: string, ref: string, goal: string): Written & { text: string } {
  const target = goalNote(root, goal);
  const { path, text } = splitRef(root, ref);
  const note = readNote(root, path);
  const lines = note.body.split("\n");
  const at = openLines(lines, text)[0];
  if (at === undefined) throw new Error(`"${text}" is not an open to-do in ${path}.`);
  const todo = parseTodoLine(lines[at])!;
  const have = fieldsOf(todo).toward ?? [];
  const line = `Toward ${titleOf(target)}: ${text} · undo`;
  if (have.some((v) => extractLinks(path, v).includes(goal))) return { path, text, line };
  lines[at] = formatTodoLine(updateTodo(todo, { toward: [...have, goalLink(path, target)] }));
  save(root, note, `toward: ${text} → ${goal} (${path})`, lines.join("\n"));
  return { path, text, line };
}
