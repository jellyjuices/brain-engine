import { writeNote } from "../core/files.ts";
import { goalAt, goalLink } from "../core/goal-note.ts";
import { changeFiles } from "../core/log.ts";
import { extractLinks, type Note, titleOf, today } from "../core/notes.ts";
import { fieldsOf, formatTodoLine, type PlacedLine, rowIndentOf, targetLinesIn, tickTodo, type TodoLine, updateTodo } from "../../shared/line/index.ts";
import { rowWords } from "../../shared/todos/index.ts";
import { onlyMatch, saveBody, type Written } from "./goal-note.ts";
import { openTodoAt } from "./priority.ts";

const openWith = <T extends PlacedLine>(lines: T[], text: string): T[] => lines.filter(({ todo }) => !todo.done && todo.text === text);

function lineToTick(lines: string[], text: string, row?: string): PlacedLine {
  const target = onlyMatch(openWith(targetLinesIn(lines), text), "open target", text);
  if (row !== undefined) return onlyMatch(openWith(target.rows, row), "open row", row, ` in "${text}"`);
  if (target.rows.some(({ todo }) => !todo.done)) throw new Error(`"${text}" has open rows. Tick a row, or remove the open rows first.`);
  return target;
}

export function crossOff(root: string, goal: string, text: string, row?: string): Written & { text: string; row?: string } {
  const note = goalAt(root, goal);
  const lines = note.body.split("\n");
  const { at, todo } = lineToTick(lines, text, row);
  lines[at] = `${rowIndentOf(lines[at])}${formatTodoLine(tickTodo(todo, today()))}`;
  const words = row === undefined ? text : rowWords(text, row);
  saveBody(root, note, `cross off: ${words} (${goal})`, lines.join("\n"));
  return { path: goal, text, ...(row !== undefined && { row }), line: `Done: ${words} · undo` };
}

export function towardWith(path: string, todo: TodoLine, goal: Note): string[] {
  const have = fieldsOf(todo).toward ?? [];
  return have.some((v) => extractLinks(path, v).includes(goal.path)) ? have : [...have, goalLink(path, goal)];
}

export function towardGoal(root: string, ref: string, goal: string): Written & { text: string } {
  const target = goalAt(root, goal);
  const { path, text, note, lines, at, todo } = openTodoAt(root, ref);
  const toward = towardWith(path, todo, target);
  const line = `Toward ${titleOf(target)}: ${text} · undo`;
  if (toward.length === fieldsOf(todo).toward?.length) return { path, text, line };
  lines[at] = formatTodoLine(updateTodo(todo, { toward }));
  changeFiles(root, [path], `toward: ${text} → ${goal} (${path})`, () => writeNote(root, path, note.meta, lines.join("\n")));
  return { path, text, line };
}
