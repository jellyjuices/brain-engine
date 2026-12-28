import { readNote, writeNote } from "../core/files.ts";
import { changeFiles } from "../core/log.ts";
import { formatTodoLine, parseTodoLine, updateTodo } from "../../shared/line/index.ts";
import { splitRef } from "./reopen.ts";

export type PriorityLevel = "high" | "normal" | "low";

interface Written {
  path: string;
  line: string;
}

function openLines(lines: string[], text: string): number[] {
  return lines.flatMap((line, i) => {
    const todo = parseTodoLine(line);
    return todo && !todo.done && todo.text === text ? [i] : [];
  });
}

export function openTodoAt(root: string, ref: string) {
  const { path, text } = splitRef(root, ref);
  const note = readNote(root, path);
  const lines = note.body.split("\n");
  const at = openLines(lines, text)[0];
  if (at === undefined) throw new Error(`"${text}" is not an open to-do in ${path}.`);
  return { path, text, note, lines, at, todo: parseTodoLine(lines[at])! };
}

export function priorityTodo(
  root: string,
  ref: string,
  level: PriorityLevel,
): Written & { text: string } {
  const { path, text, note, lines, at, todo } = openTodoAt(root, ref);
  const patch =
    level === "normal" ? { priority: undefined } : { priority: level };
  lines[at] = formatTodoLine(updateTodo(todo, patch));
  const msg = `priority: ${text} \u2192 ${level} (${path})`;
  changeFiles(root, [path], msg, () => void writeNote(root, path, note.meta, lines.join("\n")));
  return { path, text, line: `Priority ${level}: ${text} \u00b7 undo` };
}
