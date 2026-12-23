import type { TodoFields } from "../line/index.ts";
import { extractLinks } from "../links/index.ts";
import { loopsIn, type ReadLoop } from "../todos/loops.ts";

export interface CardLine {
  date: string;
  text: string;
  path: string;
}

export interface CardRelation {
  direction: "out" | "in";
  path: string;
  title: string;
  role?: string;
  heading: string;
  time?: string;
}

export interface CardTodo extends Pick<TodoFields, "text" | "due" | "every" | "priority"> {
  path: string;
  noteTitle: string;
  ref?: string;
}

export interface CardNote {
  path: string;
  title: string;
  type?: string;
  body: string;
}

const DATED = /^- (\d{4}-\d{2}-\d{2}) · (.+)$/;

function cardTodo({ text, path, noteTitle, due, every, priority }: ReadLoop): CardTodo {
  return {
    text,
    path,
    noteTitle,
    ...(due && { due }),
    ...(every && { every }),
    ...(priority && { priority }),
  };
}

export function cardTodos(own: CardNote[], others: CardNote[], subject: string): CardTodo[] {
  const open = (note: CardNote) => loopsIn(note).filter((l) => !l.done);
  const naming = others
    .filter((note) => note.path !== subject)
    .flatMap((note) => open(note).filter((l) => l.subjects?.includes(subject)));
  const seen = new Set<string>();
  return [...own.flatMap(open), ...naming].map(cardTodo).filter((t) => {
    const key = `${t.path}\n${t.text}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function nextDated(
  events: { path: string; title: string; due: string | undefined }[],
  todo: CardTodo[],
  now: string,
): CardLine | undefined {
  const dated = [
    ...events.map(({ path, title, due }) => ({ date: due, text: title, path })),
    ...todo.map(({ path, text, due }) => ({ date: due, text, path })),
  ];
  return dated
    .filter((d): d is CardLine => !!d.date && d.date >= now)
    .sort((a, b) => a.date.localeCompare(b.date))[0];
}

function datedLines(note: CardNote, about: (line: string) => boolean): CardLine[] {
  return note.body.split("\n").flatMap((line) => {
    const match = line.match(DATED);
    return match && about(line)
      ? [{ date: match[1]!, text: match[2]!.trim(), path: note.path }]
      : [];
  });
}

function doneLines(note: CardNote, whole: boolean, subject: string): CardLine[] {
  return loopsIn(note).flatMap((l) =>
    l.done && l.doneAt && (whole || l.subjects?.includes(subject))
      ? [{ date: l.doneAt, text: `Done: ${l.text}`, path: note.path }]
      : [],
  );
}

export function cardHistory(subject: CardNote, close: CardNote[]): CardLine[] {
  return [subject, ...close]
    .flatMap((note) => {
      const whole = note.path === subject.path || note.type === "Event";
      const about = (line: string) => whole || extractLinks(note.path, line).includes(subject.path);
      return [...datedLines(note, about), ...doneLines(note, whole, subject.path)];
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}
