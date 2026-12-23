import type { GroupItem } from "@shared/groups/index.ts";
import { isActiveGoal } from "./active-goals.ts";
import type { StoredNote } from "./model.ts";

export function shownGoal(
  item: GroupItem,
  picked: string | undefined,
  notes: Map<string, StoredNote>,
): { toward?: string; goal?: string } {
  const note = notes.get(picked ?? item.toward ?? "");
  return note && isActiveGoal(note) ? { toward: note.path, goal: note.title } : {};
}
