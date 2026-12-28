import { extractLinks } from "../links/index.ts";
import type { TodoFields } from "../line/index.ts";
import { loopsIn, type Loop } from "../todos/index.ts";

export interface CardLine {
  date: string;
  text: string;
  path: string;
}

export interface CardTodoLine extends Pick<TodoFields, "text" | "due" | "every" | "priority"> {
  path: string;
  noteTitle: string;
}

export interface CardNote {
  path: string;
  title: string;
  body: string;
  type?: string;
  eventDue?: string;
}

export interface CardNotes {
  subject: CardNote;
  close: CardNote[];
}

export interface CardRelation {
  direction: "out" | "in";
  path: string;
  title: string;
  role?: string;
  heading: string;
  time?: string;
}

const DATED = /^- (\d{4}-\d{2}-\d{2}) · (.+)$/;

function cardTodo({ text, path, noteTitle, due, every, priority }: Loop): CardTodoLine {
  return { text, path, noteTitle, ...(due && { due }), ...(every && { every }), ...(priority && { priority }) };
}

function openLoops(note: CardNote): Loop[] {
  return loopsIn(note).filter((l) => !l.done);
}

function firstOfEach(todos: Loop[]): Loop[] {
  const byRef = new Map<string, Loop>();
  for (const todo of todos) {
    const key = `${todo.path}\n${todo.text}`;
    if (!byRef.has(key)) byRef.set(key, todo);
  }
  return [...byRef.values()];
}

export function cardTodos({ subject, close }: CardNotes, others: CardNote[]): CardTodoLine[] {
  const own = [subject, ...close].flatMap(openLoops);
  const naming = others.flatMap(openLoops).filter((l) => l.subjects?.includes(subject.path));
  return firstOfEach([...own, ...naming]).map(cardTodo);
}

export function nextDated({ subject, close }: CardNotes, todo: CardTodoLine[], now: string): CardLine | undefined {
  const events = [subject, ...close].map((n) => ({ date: n.eventDue, text: n.title, path: n.path }));
  const dues = todo.map((t) => ({ date: t.due, text: t.text, path: t.path }));
  return [...events, ...dues]
    .filter((line): line is CardLine => !!line.date && line.date >= now)
    .sort((a, b) => a.date.localeCompare(b.date))[0];
}

function datedLines(note: CardNote, about: (line: string) => boolean): CardLine[] {
  return note.body.split("\n").flatMap((line) => {
    const match = line.match(DATED);
    return match && about(line) ? [{ date: match[1]!, text: match[2]!.trim(), path: note.path }] : [];
  });
}

function doneLines(note: CardNote, about: (todo: Loop) => boolean): CardLine[] {
  return loopsIn(note).flatMap((l) => (l.done && l.doneAt && about(l) ? [{ date: l.doneAt, text: `Done: ${l.text}`, path: note.path }] : []));
}

export function cardHistory({ subject, close }: CardNotes): CardLine[] {
  const history = (note: CardNote): CardLine[] => {
    const whole = note.path === subject.path || note.type === "Event";
    return [
      ...datedLines(note, (line) => whole || extractLinks(note.path, line).includes(subject.path)),
      ...doneLines(note, (todo) => whole || !!todo.subjects?.includes(subject.path)),
    ];
  };
  return [subject, ...close].flatMap(history).sort((a, b) => b.date.localeCompare(a.date));
}
