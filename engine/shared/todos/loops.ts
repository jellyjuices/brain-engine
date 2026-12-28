import { fieldsOf, inlineParts, parseTodoLine, todoSectionRange, type TodoFields } from "../line/index.ts";
import { extractLinks } from "../links/index.ts";

export interface Loop extends TodoFields {
  path: string;
  noteTitle: string;
  subjects?: string[];
}

export interface TitledNote {
  path: string;
  title: string;
  body: string;
}

function withTyped(todo: TodoFields): TodoFields {
  const typed = inlineParts(todo.text);
  const due = todo.due ?? typed.due;
  const people = [...new Set([...(todo.with ?? []), ...typed.names])];
  return { ...todo, ...(due && { due }), ...(people.length && { with: people }) };
}

function loopOf(note: TitledNote, todo: TodoFields): Loop {
  const subjects = [...(todo.with ?? []), ...(todo.re ?? [])].flatMap((link) => extractLinks(note.path, link));
  return { ...withTyped(todo), ...(subjects.length && { subjects }), path: note.path, noteTitle: note.title };
}

export function loopsIn(note: TitledNote): Loop[] {
  const lines = note.body.split("\n");
  const [start, end] = todoSectionRange(lines) ?? [0, 0];
  return lines.slice(start, end).flatMap((line) => {
    const todo = parseTodoLine(line);
    return todo ? [loopOf(note, fieldsOf(todo))] : [];
  });
}
