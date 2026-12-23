import { closedLine } from "../../shared/line/open.ts";
import { NOTES_HEADING, sectionRange } from "../../shared/line/sections.ts";
import { readNote, writeNote } from "../core/files.ts";
import { changeFiles } from "../core/log.ts";
import { addNoteLine } from "../todos/todos.ts";

function closeOpenLine(root: string, path: string, line: string, day: string): void {
  const note = readNote(root, path);
  const lines = note.body.split("\n");
  const range = sectionRange(lines, NOTES_HEADING);
  const closed = closedLine(line, day);
  if (!range || !closed) return;
  const at = lines.indexOf(line, range[0]);
  if (at === -1 || at >= range[1]) return;
  lines[at] = closed;
  writeNote(root, path, note.meta, lines.join("\n"));
}

export function addNoteEntry(root: string, path: string, text: string, day: string, tag?: string, closes?: string): void {
  changeFiles(root, [path], `note entry ${path}${tag ? ` ${tag}` : ""}`, () => {
    addNoteLine(root, path, text, day, true);
    if (closes) closeOpenLine(root, path, closes, day);
  });
}
