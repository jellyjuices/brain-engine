import { titleOf, typeOf, type Note } from "../core/notes.ts";
import { areasOfNote, live, type Loop } from "./todos.ts";
import { decideByOf } from "../../shared/todos/index.ts";

export interface DecisionLoop extends Loop {
  kind: "decision";
}

export function decideByLoops(notes: Note[]): DecisionLoop[] {
  const out: DecisionLoop[] = [];
  for (const n of notes) {
    const decide = live(n) && decideByOf(typeOf(n), n.meta, titleOf(n));
    if (!decide) continue;
    const areas = areasOfNote(n);
    out.push({ kind: "decision", ...decide, done: false, path: n.path, noteTitle: titleOf(n), area: areas[0], ...(areas.length > 1 && { areas }) });
  }
  return out;
}
