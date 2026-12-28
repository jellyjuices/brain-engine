import { appendToSection, tidyText } from "../../shared/line/index.ts";
import { winLine, WINS_HEADING } from "../../shared/todos/index.ts";
import { writeNote } from "../core/files.ts";
import { changeFiles } from "../core/log.ts";
import type { Note } from "../core/notes.ts";

export function addWin(root: string, general: Note, text: string, day: string, tag: string): void {
  changeFiles(root, [general.path], `win ${general.path} ${tag}`, () => {
    const body = appendToSection(general.body, WINS_HEADING, winLine(day, tidyText(text)));
    writeNote(root, general.path, general.meta, body);
  });
}
