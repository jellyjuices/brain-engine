import { goalStateOf } from "@shared/todos/index.ts";
import { isLive, todayIso, type StoredNote } from "./model.ts";

export function isActiveGoal(n: StoredNote): boolean {
  if (n.type !== "Goal" || !isLive(n)) return false;
  return goalStateOf(n.meta.status, n.meta.back, todayIso()) === "active";
}

export function activeGoals(notes: StoredNote[]): StoredNote[] {
  return notes.filter(isActiveGoal).sort((a, b) => a.title.localeCompare(b.title));
}
