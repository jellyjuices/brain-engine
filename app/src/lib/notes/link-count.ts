import type { StoredNote } from "./model.ts";
import { extractLinks } from "./model.ts";

export function linkCount(notes: StoredNote[], path: string): number {
  return notes.reduce((count, note) => {
    if (note.path === path) return count;
    const links = extractLinks(note.path, note.body);
    return count + (links.includes(path) ? 1 : 0);
  }, 0);
}
