import {
  appendToSection,
  fieldsOf,
  formatTodoLine,
  LOOPS_HEADING,
  parseTodoLine,
  updateTodo,
  type TodoLine,
  type TodoPatch,
} from "@shared/line/index.ts";
import { loopsIn, whenFrom } from "@shared/todos/index.ts";
import { referenceText, relativePath } from "@/lib/notes/insert.ts";
import { extractLinks, resolveLink, type StoredNote } from "@/lib/notes/model.ts";
import { hasPriorityMark, type PriorityPick } from "@/lib/notes/priority.ts";

interface TodoFieldsEdit {
  text?: string;
  priority?: PriorityPick;
  when?: string;
}

export interface TodoEdit extends TodoFieldsEdit {
  toward?: StoredNote;
  into?: StoredNote;
}

export interface TodoEdited {
  notes: StoredNote[];
  path: string;
  text: string;
}

const LINK_TARGET = /\]\(([^)\s]+)\)/g;

function whenPatch(when: string, now: string): TodoPatch {
  const { kind, due } = whenFrom(when, now) ?? {};
  return { due, outcome: kind === "someday" || kind === "waiting" ? kind : undefined };
}

export function todoPatch({ text, priority, when }: TodoFieldsEdit, now: string): TodoPatch {
  return {
    ...(text !== undefined && { text }),
    ...(priority && { priority: hasPriorityMark(priority) ? priority : undefined }),
    ...(when && whenPatch(when, now)),
  };
}

function towardWith(path: string, line: TodoLine, goal: StoredNote): string[] {
  const goals = fieldsOf(line).toward ?? [];
  if (goals.some((link) => extractLinks(path, link).includes(goal.path))) return goals;
  const title = goal.title.replace(/[[\]]/g, "");
  return [...goals, referenceText(path, { ...goal, title }).text];
}

function rebased(line: string, from: string, into: string): string {
  return line.replace(LINK_TARGET, (link, target: string) => {
    const path = target.startsWith("/") ? null : resolveLink(from, target);
    return path ? `](${relativePath(into, path)})` : link;
  });
}

function placeOf(home: StoredNote, text: string, edit: TodoEdit): number | undefined {
  const same = loopsIn(home).filter((loop) => loop.text === text);
  const isTextOnly = Object.keys(edit).length === 1 && edit.text !== undefined;
  return (same.find((loop) => !loop.done) ?? (isTextOnly ? same[0] : undefined))?.line;
}

export function applyTodoEdit(
  home: StoredNote,
  text: string,
  edit: TodoEdit,
  now: string,
): TodoEdited | null {
  const at = placeOf(home, text, edit);
  if (at === undefined) return null;
  const lines = home.body.split("\n");
  const line = parseTodoLine(lines[at]!)!;
  const next = updateTodo(line, {
    ...todoPatch(edit, now),
    ...(edit.toward && { toward: towardWith(home.path, line, edit.toward) }),
  });
  if (!next.text) return null;
  const { into } = edit;
  if (!into || into.path === home.path) {
    lines[at] = formatTodoLine(next);
    return { notes: [{ ...home, body: lines.join("\n") }], path: home.path, text: next.text };
  }
  lines.splice(at, 1);
  const moved = formatTodoLine(updateTodo(next, { check: undefined }));
  const landed = rebased(moved, home.path, into.path);
  return {
    notes: [
      { ...home, body: lines.join("\n") },
      { ...into, body: appendToSection(into.body, LOOPS_HEADING, landed) },
    ],
    path: into.path,
    text: parseTodoLine(landed)?.text ?? next.text,
  };
}
