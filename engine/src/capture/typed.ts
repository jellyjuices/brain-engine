import { inlineParts } from "../../shared/line/index.ts";
import type { Note } from "../core/notes.ts";
import { personNamed } from "../todos/when-words.ts";

export function typedMentions(notes: Note[], text: string): { name: string; note: Note }[] {
  return inlineParts(text).names.flatMap((name) => {
    const note = personNamed(notes, name);
    return note ? { name, note } : [];
  });
}

export function typedPeople(notes: Note[], text: string): string[] {
  return typedMentions(notes, text).map((m) => m.note.path);
}
