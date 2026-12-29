import {
  decideByOf,
  linkLabel,
  todosInView,
  type GoalNote,
  type ReadLoop,
  type TodoView,
} from "@shared/todos/index.ts";
import { isActiveGoal } from "./active-goals.ts";
import type { TodoRef } from "@/lib/sync/local-edit.ts";
import { allLoops, makeTodo, todoRef } from "./todos.ts";
import { shownTitle } from "./locks.ts";
import { eventDue, isLive, longDate, type StoredNote } from "./model.ts";
import { copy } from "@/content/index.ts";

export const TODO_VIEW_TABS: { id: TodoView; label: string }[] = [
  { id: "today", label: copy.common.today },
  { id: "soon", label: copy.todos.viewSoon },
  { id: "no-date", label: copy.common.noDate },
  { id: "on-hold", label: copy.common.onHold },
  { id: "by-goal", label: copy.todos.viewByGoal },
  { id: "all", label: copy.todos.viewAll },
];

export interface ViewTodo extends ReadLoop {
  kind?: "decision" | "event";
  goals?: string[];
  ref: string;
}

export interface TodoGroup {
  key: string;
  title: string;
  late: boolean;
  items: ViewTodo[];
}

function goalNotes(notes: StoredNote[]): GoalNote[] {
  return notes
    .filter((n) => n.type === "Goal")
    .map((n) => ({ path: n.path, title: n.title, active: isActiveGoal(n) }));
}

function decisionTodos(notes: StoredNote[]): Omit<ViewTodo, "ref">[] {
  return notes.filter(isLive).flatMap((n) => {
    const decide = decideByOf(n.type, n.meta, n.title);
    return decide
      ? { kind: "decision" as const, ...decide, done: false, path: n.path, noteTitle: n.title }
      : [];
  });
}

function eventRows(notes: StoredNote[]): Omit<ViewTodo, "ref">[] {
  return notes.filter(isLive).flatMap((n) => {
    const { path, title } = n;
    const due = eventDue(n);
    return due
      ? { kind: "event" as const, text: title, due, done: false, path, noteTitle: title }
      : [];
  });
}

export function closedTodo(todo: ViewTodo): ViewTodo {
  const { kind, text, noteTitle, goals } = todo;
  return {
    ...todo,
    text: kind ? shownTitle(text) : text,
    noteTitle: shownTitle(noteTitle),
    ...(goals && { goals: goals.map(shownTitle) }),
  };
}

export function localView(notes: StoredNote[], view: TodoView, now: string): ViewTodo[] {
  const todos: Omit<ViewTodo, "ref">[] = [
    ...allLoops(notes, { done: false }),
    ...decisionTodos(notes),
    ...eventRows(notes),
  ];
  return todosInView(view, todos, goalNotes(notes), now).map((l) =>
    closedTodo({ ...l, ref: l.kind === "event" ? l.path : todoRef(l.path, l.text) }),
  );
}

export function refOfTodo(todo: ViewTodo): TodoRef {
  const { text, path, noteTitle: subject, ref, due, every, priority } = todo;
  return makeTodo({ text, path, subject, ref, due, every, priority });
}

function isViewTodo(x: unknown): x is ViewTodo {
  const t = x as Partial<ViewTodo> | null;
  return (
    typeof t?.text === "string" &&
    typeof t.path === "string" &&
    typeof t.noteTitle === "string" &&
    typeof t.ref === "string"
  );
}

export function fromTodosResponse(data: unknown): { date: string; items: ViewTodo[] } | null {
  const d = data as { date?: unknown; items?: unknown } | null;
  if (typeof d?.date !== "string" || !Array.isArray(d.items)) return null;
  return { date: d.date, items: d.items.filter(isViewTodo) };
}

export function goalOf(todo: ReadLoop): string | undefined {
  const first = todo.toward?.[0];
  return first ? shownTitle(linkLabel(first)) : undefined;
}

function heldBy(todo: ReadLoop): string {
  const who = todo.with?.[0];
  return who ? linkLabel(who) : todo.noteTitle;
}

type Heading = Omit<TodoGroup, "items">;

function named(title: string): Heading {
  return { key: title, title, late: false };
}

function todayHeading(todo: ViewTodo, now: string): Heading {
  return (todo.due ?? now) < now
    ? { key: "late", title: copy.today.overdue, late: true }
    : { key: "today", title: copy.today.dueToday, late: false };
}

function headingsOf(view: TodoView, todo: ViewTodo, now: string): Heading[] {
  if (view === "today") return [todayHeading(todo, now)];
  if (view === "soon")
    return [{ key: todo.due ?? "", title: longDate(todo.due ?? now), late: false }];
  if (view === "on-hold") return [named(heldBy(todo))];
  if (view === "by-goal") return (todo.goals ?? [goalOf(todo) ?? todo.noteTitle]).map(named);
  return [named(todo.noteTitle)];
}

const KEEP_ORDER: readonly TodoView[] = ["today", "soon"];

export function groupView(view: TodoView, items: ViewTodo[], now: string): TodoGroup[] {
  const groups = new Map<string, TodoGroup>();
  for (const todo of items)
    for (const heading of headingsOf(view, todo, now)) {
      const group = groups.get(heading.key) ?? { ...heading, items: [] };
      group.items.push(todo);
      groups.set(heading.key, group);
    }
  const list = [...groups.values()];
  if (KEEP_ORDER.includes(view)) return list.sort((a, b) => Number(b.late) - Number(a.late));
  return list.sort((a, b) => a.title.localeCompare(b.title));
}
