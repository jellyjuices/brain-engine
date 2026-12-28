import { isActiveGoal } from "./active-goals.ts";
import type { StoredNote } from "./model.ts";
import type { LinkedNote } from "./properties.ts";
import { isPickable } from "./types.ts";

export function linkChoices(notes: StoredNote[], own: string): StoredNote[] {
  return notes.filter((note) => note.path !== own && (isPickable(note) || isActiveGoal(note)));
}

export function linkTo({ path, title, type }: StoredNote): LinkedNote {
  return { path, title, type };
}
