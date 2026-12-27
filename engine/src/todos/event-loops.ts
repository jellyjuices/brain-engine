import { eventDue, titleOf, type Note } from "../core/notes.ts";
import { areaFields, live, type Loop } from "./todos.ts";

export interface EventLoop extends Loop {
  kind: "event";
}

export function eventLoops(notes: Note[]): EventLoop[] {
  return notes.filter(live).flatMap((n) => {
    const due = eventDue(n);
    const title = titleOf(n);
    return due ? [{ kind: "event" as const, text: title, due, done: false, path: n.path, noteTitle: title, ...areaFields(n) }] : [];
  });
}
