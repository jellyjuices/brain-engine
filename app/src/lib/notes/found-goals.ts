import type { GroupItem } from "@shared/groups/index.ts";
import { goalStateOf } from "@shared/todos/index.ts";
import { todayIso, type StoredNote } from "./model.ts";

function isActiveGoalNote(n: StoredNote): boolean {
  if (n.type !== "Goal" || !n.path.startsWith("goals/")) return false;
  return goalStateOf(n.meta.status, n.meta.back, todayIso()) === "active";
}

export function activeGoals(notes: StoredNote[]): StoredNote[] {
  return notes.filter(isActiveGoalNote).sort((a, b) => a.title.localeCompare(b.title));
}

export function shownGoal(
  item: GroupItem,
  picked: string | undefined,
  notes: Map<string, StoredNote>,
): { toward?: string; goal?: string } {
  const note = notes.get(picked ?? item.toward ?? "");
  return note && isActiveGoalNote(note) ? { toward: note.path, goal: note.title } : {};
}
