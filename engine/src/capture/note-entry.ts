import { changeFiles } from "../core/log.ts";
import { addNoteLine } from "../todos/todos.ts";

export function addNoteEntry(root: string, path: string, text: string, day: string, tag?: string): void {
  changeFiles(root, [path], `note entry ${path}${tag ? ` ${tag}` : ""}`, () => addNoteLine(root, path, text, day, true));
}
