import { inlineParts } from "../../shared/line/index.ts";
import type { Note } from "../core/notes.ts";
import { parseWhen, personNamed } from "../todos/when-words.ts";

const DAY_WORD =
  /(?<![\p{L}\p{N}_'’-])(today|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday)(?![\p{L}\p{N}_'’-])/iu;

export function typedDue(text: string, now: string): string | undefined {
  const iso = inlineParts(text).due;
  if (iso) return iso;
  const word = DAY_WORD.exec(text)?.[1];
  return word ? parseWhen(word, now).due : undefined;
}

export function typedMentions(notes: Note[], text: string): { name: string; note: Note }[] {
  return inlineParts(text).names.flatMap((name) => {
    const note = personNamed(notes, name);
    return note ? { name, note } : [];
  });
}

export function typedPeople(notes: Note[], text: string): string[] {
  return typedMentions(notes, text).map((m) => m.note.path);
}
