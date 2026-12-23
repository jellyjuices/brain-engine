import { isoDay } from "@shared/todos/index.ts";
import type { GoalTieKind, GoalView } from "@shared/todos/index.ts";
import type { TieEnd } from "@/lib/sync/goal-writes.ts";
import { areasOf } from "./goals.ts";
import { isLive, todayIso, type StoredNote } from "./model.ts";

export function monthsAhead(count: number, now = todayIso()): string {
  const [year = 0, month = 1, day = 1] = now.split("-").map(Number);
  const lastDay = new Date(year, month + count, 0);
  lastDay.setDate(Math.min(day, lastDay.getDate()));
  return isoDay(lastDay);
}

export interface TieChoice extends TieEnd {
  isTied: boolean;
}

export function tieChoices(goal: GoalView, notes: StoredNote[], kind: GoalTieKind): TieChoice[] {
  const tied = new Map(goal.ties.map((tie) => [tie.path, tie.kind]));
  return notes
    .filter((note) => note.type === "Goal" && isLive(note) && note.path !== goal.path)
    .filter((note) => (tied.get(note.path) ?? kind) === kind)
    .map((note) => ({
      path: note.path,
      title: note.title,
      areas: areasOf(note),
      isTied: tied.has(note.path),
    }))
    .sort((a, b) => a.title.localeCompare(b.title));
}

export function changesAreas(goal: GoalView, areas: string[]): boolean {
  return [...areas].sort().join() !== [...goal.areas].sort().join();
}
