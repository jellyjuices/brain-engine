import { extractLinks } from "@shared/links/index.ts";
import type { StoredNote } from "./model.ts";

export function linkCount(notes: StoredNote[], path: string): number {
  return notes
    .filter((note) => note.path !== path)
    .flatMap((note) => note.body.split("\n").map((line) => extractLinks(note.path, line)))
    .filter((links) => links.includes(path)).length;
}
