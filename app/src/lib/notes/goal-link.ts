import { extractLinks } from "@shared/links/index.ts";
import { allLoops } from "./todos.ts";
import type { StoredNote } from "./model.ts";

export interface TodoPick {
  key: string;
  text: string;
  path?: string;
  noteTitle?: string;
}

export function openTodoPicks(notes: StoredNote[], goalPath?: string): TodoPick[] {
  return allLoops(notes, { done: false })
    .filter((l) => !goalPath || !l.toward?.some((v) => extractLinks(l.path, v).includes(goalPath)))
    .map((l) => ({
      key: `${l.path}::${l.text}`,
      text: l.text,
      path: l.path,
      noteTitle: l.noteTitle,
    }));
}
