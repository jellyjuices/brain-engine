import { isDay } from "./dates.ts";

export const GOAL_STATES = ["active", "paused", "done", "archived"] as const;
export type GoalState = (typeof GOAL_STATES)[number];
export const OLD_GOAL_STATE = "later";

export function isGoalState(value: unknown): value is GoalState {
  return (GOAL_STATES as readonly unknown[]).includes(value);
}

export function goalStateOf(status: unknown, back: unknown, now: string): GoalState {
  if (status === OLD_GOAL_STATE) return "archived";
  if (!isGoalState(status)) return "active";
  return status === "paused" && isDay(back) && back <= now ? "active" : status;
}
