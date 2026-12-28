import { subjectsNamed } from "../capture/file.ts";
import { typedMentions } from "../capture/typed.ts";
import type { Note } from "../core/notes.ts";

export function subjectsIn(notes: Note[], text: string): Note[] {
  return [...new Set([...typedMentions(notes, text).map((m) => m.note), ...subjectsNamed(notes, text)])];
}
