import { NOTES_HEADING } from "@shared/line/index.ts";
import { withoutFiledLine } from "@/lib/notes/filed-line.ts";
import type { StoredNote } from "@/lib/notes/model.ts";

function withLine(body: string, line: string): string {
  const [head, ...lines] = body.split("\n").filter(Boolean);
  return [head ?? NOTES_HEADING, "", ...lines, line].join("\n");
}

export function lineRemoved(notes: StoredNote[], from: string, line: string): StoredNote[] {
  return notes.map((note) =>
    note.path === from ? { ...note, body: withoutFiledLine(note.body, line) ?? note.body } : note,
  );
}

export function lineMoved(
  notes: StoredNote[],
  from: string,
  line: string,
  into: StoredNote,
): StoredNote[] {
  const added = notes.some((note) => note.path === into.path) ? notes : [...notes, into];
  return lineRemoved(added, from, line).map((note) =>
    note.path === into.path ? { ...note, body: withLine(note.body, line) } : note,
  );
}
