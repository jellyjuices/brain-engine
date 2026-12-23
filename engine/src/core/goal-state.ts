import { goalStateOf, isDay, isGoalState, type GoalState, type GoalStops } from "../../shared/todos/index.ts";
import { isGoal } from "./goal-note.ts";
import { DIRS, folderOf, type Meta, type Note, str, summary, today, typeOf } from "./notes.ts";

export function goalState(n: Note): GoalState {
  return folderOf(n) === DIRS.archive ? "archived" : goalStateOf(n.meta.status, n.meta.back, today());
}

export const isActiveGoal = (n: Note) => isGoal(n) && goalState(n) === "active";

export const hasStatus = (n: Note, status: string) => (typeOf(n) === "Goal" ? goalState(n) : summary(n).status) === status;

export function goalStops(n: Note): GoalStops {
  const { status, back, stopped } = n.meta;
  const state = goalState(n);
  const when = str(n.meta.when);
  return {
    state,
    backToday: status === "paused" && state === "active" && back === today(),
    ...(status === "paused" && isDay(back) && { back }),
    ...(state !== "active" && isDay(stopped) && { stopped }),
    ...(when && { when }),
  };
}

function backDay(raw: string | undefined): string {
  const back = raw?.trim();
  if (!back) throw new Error("A pause needs a date to come back.");
  if (!isDay(back)) throw new Error(`"${back}" is not a date. Use one like 2026-05-04.`);
  if (back <= today()) throw new Error("The date to come back must be after today.");
  return back;
}

export function withGoalStatus(meta: Meta, status: string, back?: string): Meta {
  if (!isGoalState(status)) throw new Error(`"${status}" is not a goal status.`);
  const next: Meta = { ...meta, status };
  if (status === "paused") next.back = backDay(back);
  else if (back?.trim()) throw new Error("Only a paused goal has a date to come back.");
  else delete next.back;
  if (status === "active" || status === "paused") delete next.stopped;
  else if (meta.status !== status || !isDay(meta.stopped)) next.stopped = today();
  return next;
}
