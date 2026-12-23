import { goalState } from "../core/goal-state.ts";
import { titleOf, typeOf, type Note } from "../core/notes.ts";
import type { GoalNote } from "../../shared/todos/index.ts";

export function goalNotes(notes: Note[]): GoalNote[] {
  return notes
    .filter((n) => typeOf(n) === "Goal")
    .map((n) => ({ path: n.path, title: titleOf(n), active: goalState(n) === "active" }));
}
