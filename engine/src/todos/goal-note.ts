import { readFileSync } from "node:fs";
import { join } from "node:path";
import { readNote, writeAtomic } from "../core/files.ts";
import { changeFiles } from "../core/log.ts";
import { type Note, typeOf } from "../core/notes.ts";

export interface Written {
  path: string;
  line: string;
}

export function goalNote(root: string, path: string): Note {
  const note = readNote(root, path);
  if (typeOf(note) !== "Goal") throw new Error(`${path} is not a goal.`);
  return note;
}

export function saveBody(root: string, note: Note, msg: string, body: string): void {
  const file = join(root, note.path);
  const raw = readFileSync(file, "utf8");
  const plain = raw.replace(/\r\n/g, "\n");
  const next = plain.slice(0, plain.length - note.body.length) + body;
  changeFiles(root, [note.path], msg, () => writeAtomic(file, raw === plain ? next : next.replace(/\n/g, "\r\n")));
}

export function onlyMatch<T>(found: T[], kind: string, words: string, where = ""): T {
  if (found.length > 1) throw new Error(`${found.length} ${kind}s read "${words}"${where}. Change the words of one first.`);
  const [match] = found;
  if (match === undefined) throw new Error(`No ${kind} matches "${words}"${where}.`);
  return match;
}
