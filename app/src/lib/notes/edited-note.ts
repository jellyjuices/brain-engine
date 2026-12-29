import { str } from "./facts.ts";
import type { StoredNote } from "./model.ts";

interface Edited {
  body: string;
  tags?: string[];
  title?: string;
  date?: string;
}

export function editedNote(note: StoredNote, { body, tags, title, date }: Edited): StoredNote {
  const [, time] = str(note.meta.date).split("T");
  const meta = date ? { ...note.meta, date: time ? `${date}T${time}` : date } : note.meta;
  return { ...note, body, meta, tags: tags ?? note.tags, title: title ?? note.title };
}
