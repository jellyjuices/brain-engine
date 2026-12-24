import {
  fieldsOf,
  inlineParts,
  parseTodoLine,
  todoSectionRange,
  type TodoFields,
} from "../line/index.ts";
import { extractLinks } from "../links/index.ts";

export interface ReadLoop extends TodoFields {
  path: string;
  noteTitle: string;
  subjects?: string[];
}

export const DAY_GROUPS = ["overdue", "today", "waiting"] as const;
export type DayGroup = (typeof DAY_GROUPS)[number];

function withTyped(todo: TodoFields): TodoFields {
  const typed = inlineParts(todo.text);
  const due = todo.due ?? typed.due;
  const names = [...(todo.with ?? []), ...typed.names.filter((n) => !todo.with?.includes(n))];
  return { ...todo, ...(due && { due }), ...(names.length && { with: names }) };
}

export function loopsIn(note: {
  path: string;
  title: string;
  body: string;
}): (ReadLoop & { line: number })[] {
  const lines = note.body.split("\n");
  const range = todoSectionRange(lines);
  if (!range) return [];
  const out: (ReadLoop & { line: number })[] = [];
  for (let i = range[0]; i < range[1]; i++) {
    const parsed = parseTodoLine(lines[i]!);
    if (!parsed) continue;
    const todo = fieldsOf(parsed);
    const subjects = [...(todo.with ?? []), ...(todo.re ?? [])].flatMap((x) =>
      extractLinks(note.path, x),
    );
    out.push({
      ...withTyped(todo),
      ...(subjects.length && { subjects }),
      path: note.path,
      noteTitle: note.title,
      line: i,
    });
  }
  return out;
}

export function groupOf(
  due: string | undefined,
  outcome: string | undefined,
  now: string,
): DayGroup | undefined {
  if (due && due < now) return "overdue";
  if (due === now) return "today";
  if (outcome === "waiting") return "waiting";
  return undefined;
}
