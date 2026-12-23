import { isDay } from "./dates.ts";
import type { GoalLists, GoalSummary } from "./goals.ts";

const LAST_PLACE = Number.MAX_SAFE_INTEGER;
const NO_DATE = "9999";
const NO_BACK_DATE = "9998";
const AFTER_PAUSED = "9999";

export type GoalPlace = Pick<GoalSummary, "title" | "order" | "when" | "lastTick">;

const dateOf = ({ when }: GoalPlace) => (isDay(when) ? when : NO_DATE);
const byTick = (a: GoalPlace, b: GoalPlace) => (b.lastTick ?? "").localeCompare(a.lastTick ?? "");

export function byGoalOrder(a: GoalPlace, b: GoalPlace): number {
  return (a.order ?? LAST_PLACE) - (b.order ?? LAST_PLACE) || dateOf(a).localeCompare(dateOf(b)) || byTick(a, b) || a.title.localeCompare(b.title);
}

const backOf = (goal: GoalSummary) => (goal.state === "paused" ? (goal.back ?? NO_BACK_DATE) : AFTER_PAUSED);

function byStop(a: GoalSummary, b: GoalSummary): number {
  return backOf(a).localeCompare(backOf(b)) || (b.stopped ?? "").localeCompare(a.stopped ?? "") || a.title.localeCompare(b.title);
}

export function goalListsOf(all: GoalSummary[]): GoalLists {
  return {
    goals: all.filter((goal) => goal.state === "active").sort(byGoalOrder),
    stopped: all.filter((goal) => goal.state !== "active").sort(byStop),
  };
}
