import { readFileSync } from "node:fs";
import { join, posix } from "node:path";
import { randomBytes } from "node:crypto";
import { type Note, titleOf, today, typeOf } from "../core/notes.ts";
import { loadAll, readNote, writeNote } from "../core/files.ts";
import { diffLines, log } from "../core/log.ts";
import type { UndoStep } from "../core/log-entry.ts";
import { newNote } from "../capture/actions.ts";
import { addNoteLine } from "./todos.ts";
import { doneHistoryLine, dropTodo, fieldsOf, formatTodoLine, parseTodoLine, rollTodo, tickTodo, type TodoLine, todoSectionRange, updateTodo } from "../../shared/line/index.ts";
import { parseWhen, personNamed, subjectTitled } from "./when-words.ts";
import { change } from "./undo.ts";
import { type Item, resolve } from "./day-list.ts";

function editTodo(root: string, item: Item, fn: (l: TodoLine) => string[]): void {
  const note = readNote(root, item.path);
  const lines = note.body.split("\n");
  const [from, to] = todoSectionRange(lines) ?? [0, 0];
  const i = lines.findIndex((line, at) => {
    const todo = at >= from && at < to ? parseTodoLine(line) : null;
    return todo && !todo.done && todo.text === item.text;
  });
  if (i === -1) throw new Error(`"${item.text}" is no longer open in ${item.path}. Run brain to see the list again.`);
  lines.splice(i, 1, ...fn(parseTodoLine(lines[i])!));
  writeNote(root, item.path, note.meta, lines.join("\n"));
}

function editEvent(root: string, item: Item, fields: Record<string, string>): void {
  const note: Note = readNote(root, item.path);
  if (typeOf(note) !== "Event") throw new Error(`${item.path} is not an event.`);
  writeNote(root, item.path, { ...note.meta, ...fields }, note.body);
}

const where = (item: Item) => (item.kind === "event" ? "" : ` · ${item.subject}`);

export interface Extra {
  note?: string;
  also?: () => void;
}

const noteLineFor = (text: string | undefined) => {
  const oneLine = text?.replace(/\s*\n\s*/g, " ").trim();
  return oneLine ? `- ${today()} · ${oneLine}` : undefined;
};

function eventNote(root: string, item: Item, note: string | undefined): void {
  const oneLine = note?.replace(/\s*\n\s*/g, " ").trim();
  if (oneLine) addNoteLine(root, item.path, oneLine);
}

export function done(root: string, ref: string, extra: Extra = {}): { item: Item; next?: string; line: string } {
  const item = resolve(root, ref);
  let next: string | undefined;
  change(root, item.path, `done: ${item.text} (${item.path})`, () => {
    if (item.kind === "event") {
      editEvent(root, item, { status: "done" });
      eventNote(root, item, extra.note);
      return extra.also?.();
    }
    editTodo(root, item, (l) => {
      const note = noteLineFor(extra.note);
      const rolled = rollTodo(l, today());
      if (!rolled) return [formatTodoLine(tickTodo(l, today())), ...(note ? [note] : [])];
      next = fieldsOf(rolled).due;
      return [formatTodoLine(rolled), doneHistoryLine(l, today()), ...(note ? [note] : [])];
    });
    extra.also?.();
  });
  return { item, next, line: `Done: ${item.text}${where(item)}${next ? ` · next due ${next}` : ""} · undo` };
}

interface Waiting {
  field: "with" | "re";
  subject: Note;
}

const WAITING_WORDS: Record<Waiting["field"], string> = { with: "waiting on", re: "waiting for" };

const newWaitingNote = (root: string, type: string, title: string, description: string): Note =>
  newNote(root, type, title, { description: description.slice(0, 150), generated: { by: "brain", at: new Date().toISOString() } });

function waitingFor(root: string, item: Item, who: string | undefined, what: string | undefined): Waiting | undefined {
  if (who) return { field: "with", subject: personNamed(loadAll(root), who) ?? newWaitingNote(root, "Person", who, `Someone the owner is waiting on for: ${item.text}`) };
  if (what) return { field: "re", subject: subjectTitled(loadAll(root), what) ?? newWaitingNote(root, "Thing", what, `Something the owner is waiting for, for: ${item.text}`) };
  return undefined;
}

function linkFields(l: TodoLine, item: Item, waiting: Waiting | undefined): { with?: string[]; re?: string[] } {
  const fields = fieldsOf(l);
  const links = { with: fields.with, re: fields.re };
  if (!waiting) return links;
  const { field, subject } = waiting;
  const link = `[${titleOf(subject)}](${posix.relative(posix.dirname(item.path), subject.path)})`;
  const now = links[field] ?? [];
  return now.includes(link) ? links : { ...links, [field]: [...now, link] };
}

export function move(root: string, ref: string, when: string, opts: { who?: string; what?: string } = {}): { item: Item; line: string } {
  const item = resolve(root, ref);
  const w = parseWhen(when);
  const tidy = (t?: string) => (w.outcome === "waiting" ? t?.replace(/\s+/g, " ").trim() || undefined : undefined);
  const who = tidy(opts.who);
  const what = who ? undefined : tidy(opts.what);
  let label = w.label;
  change(root, item.path, `move: ${item.text} to ${who ? `waiting on ${who}` : what ? `waiting for ${what}` : w.label} (${item.path})`, () => {
    if (item.kind === "event") {
      if (!w.due) throw new Error("An event needs a date. Use today, tomorrow, a weekday or YYYY-MM-DD.");
      return editEvent(root, item, { date: w.due });
    }
    const waiting = waitingFor(root, item, who, what);
    if (waiting) label = `${WAITING_WORDS[waiting.field]} ${titleOf(waiting.subject)}`;
    editTodo(root, item, (l) => [formatTodoLine(updateTodo(l, { due: w.due, outcome: w.outcome, ...linkFields(l, item, waiting) }))]);
  });
  return { item, line: `Moved: ${item.text}${where(item)} → ${label} · undo` };
}

export function drop(root: string, ref: string, extra: Extra = {}): { item: Item; line: string } {
  const item = resolve(root, ref);
  change(root, item.path, `drop: ${item.text} (${item.path})`, () => {
    if (item.kind === "event") {
      editEvent(root, item, { status: "cancelled" });
      return eventNote(root, item, extra.note);
    }
    editTodo(root, item, (l) => {
      const note = noteLineFor(extra.note);
      return [formatTodoLine(dropTodo(l, today())), ...(note ? [note] : [])];
    });
  });
  return { item, line: `Deleted: ${item.text}${where(item)} · undo` };
}
