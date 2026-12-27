import type { TodoFields } from "../line/index.ts";
import { activeGoalsOf, type GoalNote } from "./by-goal.ts";
import { addDays } from "./dates.ts";
import { DAY_GROUPS, type DayGroup, type ReadLoop } from "./loops.ts";

export const TODO_VIEWS = ["today", "soon", "no-date", "on-hold", "by-goal", "all"] as const;
export type TodoView = (typeof TODO_VIEWS)[number];

const SOON_DAYS = 14;

type ViewTodo = Pick<TodoFields, "due" | "outcome"> & { kind?: string; goals?: string[] };

const MATCH: Record<TodoView, (t: ViewTodo, now: string) => boolean> = {
  today: (t, now) => !!t.due && t.due <= now,
  soon: (t, now) => !!t.due && t.due > now && t.due <= addDays(now, SOON_DAYS),
  "no-date": (t) => !t.due && t.outcome !== "waiting",
  "on-hold": (t) => t.outcome === "waiting",
  "by-goal": (t) => !!t.goals?.length,
  all: () => true,
};

export function isTodoView(value: string): value is TodoView {
  return (TODO_VIEWS as readonly string[]).includes(value);
}

export function inTodoView(view: TodoView, todo: ViewTodo, now: string): boolean {
  if (todo.kind === "event") return view === "today" && todo.due === now;
  return MATCH[view](todo, now);
}

export function byDue(a: { due?: string; text: string }, b: { due?: string; text: string }): number {
  return (a.due ?? "9999").localeCompare(b.due ?? "9999") || a.text.localeCompare(b.text);
}

type Ordered = Pick<TodoFields, "due" | "text" | "priority">;

const RANK = { high: 0, normal: 1, low: 2 };

const byPriority = (a: Ordered, b: Ordered) => RANK[a.priority ?? "normal"] - RANK[b.priority ?? "normal"];
const byDate = (a: Ordered, b: Ordered) => (a.due ?? "9999").localeCompare(b.due ?? "9999");
const byWords = (a: Ordered, b: Ordered) => a.text.localeCompare(b.text);
const lateRank = (t: Ordered, now: string) => Number(!(t.due && t.due < now));

export function todoOrder(view: TodoView, now: string): (a: Ordered, b: Ordered) => number {
  if (view === "today") return (a, b) => lateRank(a, now) - lateRank(b, now) || byPriority(a, b) || byDue(a, b);
  if (view === "soon") return (a, b) => byDate(a, b) || byPriority(a, b) || byWords(a, b);
  return (a, b) => byPriority(a, b) || byDue(a, b);
}

export function todosInView<T extends ReadLoop>(
  view: TodoView,
  todos: T[],
  goals: GoalNote[],
  now: string,
): (T & { goals?: string[] })[] {
  const goalsOf = activeGoalsOf(goals);
  const placed = view === "by-goal" ? todos.map((t) => ({ ...t, goals: goalsOf(t) })) : todos;
  return placed
    .filter((t) => !t.dropped && inTodoView(view, t, now))
    .sort(todoOrder(view, now));
}

type Grouped = Ordered & { group: DayGroup };

export function dayOrder(now: string): (a: Grouped, b: Grouped) => number {
  const inGroup = todoOrder("today", now);
  return (a, b) => DAY_GROUPS.indexOf(a.group) - DAY_GROUPS.indexOf(b.group) || inGroup(a, b);
}
