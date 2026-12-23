import { goalState } from "../core/goal-state.ts";
import { extractLinks, typeOf, type Note } from "../core/notes.ts";
import type { Loop } from "./todos.ts";

export function keepsActiveGoal(notes: Note[]): (l: Loop) => boolean {
  const stopped = new Set(notes.filter((n) => typeOf(n) === "Goal" && goalState(n) !== "active").map((n) => n.path));
  return (l) => {
    const goals = (l.toward ?? []).flatMap((v) => extractLinks(l.path, v));
    return !goals.length || goals.some((path) => !stopped.has(path));
  };
}
