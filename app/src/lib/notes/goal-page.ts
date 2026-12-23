import {
  isDay,
  todoOrder,
  type GoalStep,
  type GoalStops,
  type GoalTarget,
  type GoalView,
} from "@shared/todos/index.ts";
import { copy } from "@/content/index.ts";
import { niceDate, todayIso } from "./model.ts";

const YEAR_MONTHS = 12;

function monthsBetween(day: string, now: string): number {
  const [year = 0, month = 0] = day.split("-").map(Number);
  const [thisYear = 0, thisMonth = 0] = now.split("-").map(Number);
  return Math.abs((year - thisYear) * YEAR_MONTHS + month - thisMonth);
}

export function goalDay(day: string, now = todayIso()): string {
  const near = monthsBetween(day, now) < YEAR_MONTHS;
  return near ? niceDate(day) : `${niceDate(day)}, ${day.slice(0, 4)}`;
}

export function stopWords(goal: GoalStops, now = todayIso()): string | undefined {
  if (goal.state === "active") return undefined;
  const words = copy.goals.stops[goal.state];
  const day = goal.state === "paused" ? goal.back : goal.stopped;
  return isDay(day) ? words.on(goalDay(day, now)) : words.name;
}

export function whenWords(goal: GoalStops, now = todayIso()): string | undefined {
  const when = goal.when?.trim();
  if (!when || goal.state !== "active") return undefined;
  return isDay(when) ? copy.goals.by(goalDay(when, now)) : when;
}

export function openTargets(goal: GoalView): GoalTarget[] {
  return goal.targets.filter((target) => !target.done && target.path === goal.path);
}

export function ownTodos(goal: GoalView): GoalStep[] {
  const subgoals = new Set(goal.subgoals.map((sub) => sub.path));
  return goal.toward.filter((step) => !subgoals.has(step.path));
}

export function nextTodo(goal: GoalView, now = todayIso()): GoalStep | undefined {
  if (goal.state !== "active") return undefined;
  return ownTodos(goal)
    .filter((step) => !step.done)
    .sort(todoOrder("all", now))[0];
}

export function isNewGoal(goal: GoalView): boolean {
  return !goal.why.trim() && openTargets(goal).length === 0 && ownTodos(goal).length === 0;
}
