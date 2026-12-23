import { posix } from "node:path";
import { writeNote } from "../core/files.ts";
import { changeFiles } from "../core/log.ts";
import { extractLinks, titleOf, today, type Note } from "../core/notes.ts";
import { appendToSection, fieldsOf, formatTodoLine, newTodoLine, type PlacedLine, rowIndentOf, TARGETS_HEADING, targetLinesIn, tickTodo, tidyText, updateTodo } from "../../shared/line/index.ts";
import { rowWords } from "../../shared/todos/index.ts";
import { goalNote, onlyMatch, saveBody, type Written } from "./goal-note.ts";
import { openTodoAt } from "./priority.ts";

const openWith = <T extends PlacedLine>(lines: T[], text: string): T[] => lines.filter(({ todo }) => !todo.done && todo.text === text);

function lineToTick(lines: string[], text: string, row?: string): PlacedLine {
  const target = onlyMatch(openWith(targetLinesIn(lines), text), "open target", text);
  if (row !== undefined) return onlyMatch(openWith(target.rows, row), "open row", row, ` in "${text}"`);
  if (target.rows.some(({ todo }) => !todo.done)) throw new Error(`"${text}" has open rows. Tick a row, or remove the open rows first.`);
  return target;
}

export function crossOff(root: string, goal: string, text: string, row?: string): Written & { text: string; row?: string } {
  const note = goalNote(root, goal);
  const lines = note.body.split("\n");
  const { at, todo } = lineToTick(lines, text, row);
  lines[at] = `${rowIndentOf(lines[at])}${formatTodoLine(tickTodo(todo, today()))}`;
  const words = row === undefined ? text : rowWords(text, row);
  saveBody(root, note, `cross off: ${words} (${goal})`, lines.join("\n"));
  return { path: goal, text, ...(row !== undefined && { row }), line: `Done: ${words} · undo` };
}

export function addTargets(root: string, goal: string, texts: string[]): Written & { targets: string[] } {
  const note = goalNote(root, goal);
  const targets = texts.map(tidyText).filter(Boolean);
  if (!targets.length) throw new Error("Say the words of each target.");
  const body = targets.reduce((next, text) => appendToSection(next, TARGETS_HEADING, newTodoLine({ text })), note.body);
  saveBody(root, note, `targets: ${targets.join(", ")} (${goal})`, body);
  return { path: goal, targets, line: `Added ${targets.length} to ${titleOf(note)} · undo` };
}

const goalLink = (from: string, goal: Note) => `[${titleOf(goal).replace(/[[\]]/g, "")}](${posix.relative(posix.dirname(from), goal.path)})`;

export function towardGoal(root: string, ref: string, goal: string): Written & { text: string } {
  const target = goalNote(root, goal);
  const { path, text, note, lines, at, todo } = openTodoAt(root, ref);
  const have = fieldsOf(todo).toward ?? [];
  const line = `Toward ${titleOf(target)}: ${text} · undo`;
  if (have.some((v) => extractLinks(path, v).includes(goal))) return { path, text, line };
  lines[at] = formatTodoLine(updateTodo(todo, { toward: [...have, goalLink(path, target)] }));
  changeFiles(root, [path], `toward: ${text} → ${goal} (${path})`, () => writeNote(root, path, note.meta, lines.join("\n")));
  return { path, text, line };
}
