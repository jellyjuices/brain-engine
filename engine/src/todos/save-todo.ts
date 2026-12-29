import { moveLine } from "../capture/sorted.ts";
import { readNote, writeNote } from "../core/files.ts";
import { goalAt } from "../core/goal-note.ts";
import { shownText } from "../core/ai-view.ts";
import { changeFiles, shownLog } from "../core/log.ts";
import { formatTodoLine, parseTodoLine, tidyText, type TodoLine, type TodoPatch, todoSectionRange, updateTodo } from "../../shared/line/index.ts";
import { towardWith } from "./goal-targets.ts";
import type { PriorityLevel } from "./priority.ts";
import { splitRef } from "./reopen.ts";
import { parseWhen } from "./when-words.ts";

export interface TodoEdit {
  text?: string;
  priority?: PriorityLevel;
  toward?: string;
  when?: string;
  into?: string;
}

export interface SavedTodo {
  path: string;
  text: string;
  line: string;
}

function patchFor(root: string, path: string, todo: TodoLine, edit: TodoEdit): TodoPatch {
  const patch: TodoPatch = {};
  if (edit.text !== undefined) patch.text = tidyText(edit.text);
  if (patch.text === "") throw new Error("Say the new words for the to-do.");
  if (edit.priority) patch.priority = edit.priority === "normal" ? undefined : edit.priority;
  if (edit.toward) patch.toward = towardWith(path, todo, goalAt(root, edit.toward));
  if (!edit.when) return patch;
  const { due, outcome } = parseWhen(edit.when);
  return { ...patch, due, outcome };
}

function placeOf(lines: string[], [from, to]: [number, number], text: string, done: boolean): number {
  return lines.findIndex((line, at) => {
    const todo = at >= from && at < to ? parseTodoLine(line) : null;
    return todo !== null && todo.done === done && todo.text === text;
  });
}

function findLine(lines: string[], range: [number, number], text: string, edit: TodoEdit): number {
  const open = placeOf(lines, range, text, false);
  const textOnly = Object.values(edit).filter((value) => value !== undefined).length === 1 && edit.text !== undefined;
  return open === -1 && textOnly ? placeOf(lines, range, text, true) : open;
}

export function saveTodo(root: string, ref: string, edit: TodoEdit, tag?: string): SavedTodo {
  const { path, text } = splitRef(root, ref);
  const note = readNote(root, path);
  const lines = note.body.split("\n");
  const range = todoSectionRange(lines) ?? [0, 0];
  const at = findLine(lines, range, text, edit);
  if (at === -1) throw new Error(`"${text}" is no longer in ${path}. Refresh the list.`);
  const todo = parseTodoLine(lines[at])!;
  const next = updateTodo(todo, patchFor(root, path, todo, edit));
  const edited = formatTodoLine(next);
  const saved = { text: next.text, line: `Changed: ${next.text} · undo` };
  if (edit.into && edit.into !== path) {
    moveLine(root, path, lines[at], edit.into, { edited, range, tag });
    return { path: edit.into, ...saved };
  }
  if (edited === formatTodoLine(todo)) return { path, text, line: `No change to ${text}` };
  lines[at] = edited;
  changeFiles(root, [path], `edit: ${text} → ${next.text} (${path})${tag ? ` ${tag}` : ""}`, () => writeNote(root, path, note.meta, lines.join("\n")));
  return { path, ...saved };
}

export function savedBefore(root: string, tag: string): SavedTodo | undefined {
  const steps = shownLog(root).find((entry) => entry.msg.endsWith(tag))?.undo ?? [];
  const written = steps.flatMap(({ path, added, removed }) => added.filter((line) => !removed.includes(line)).map((line) => ({ path, todo: parseTodoLine(shownText(path, line)) })));
  const hit = written.find(({ todo }) => todo !== null);
  return hit && { path: hit.path, text: hit.todo!.text, line: `Changed: ${hit.todo!.text} · undo` };
}
