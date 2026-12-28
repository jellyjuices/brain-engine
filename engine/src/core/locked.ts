import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { lockCheck, wordCheck } from "../../shared/locked/index.ts";
import { seeingAll } from "./ai-view.ts";
import { notePaths, readNote } from "./files.ts";
import { type Note, titleOf } from "./notes.ts";
import { readPrivacy } from "./privacy.ts";

interface Checked {
  stamp: string;
  title?: string;
}

interface Known {
  words: string;
  notes: Map<string, Checked>;
}

const known = new Map<string, Known>();

const wholeFile = (raw: string): string => `${raw}\n${raw.replace(/[-_]+/g, " ")}`;

export function lockedCheck(words = readPrivacy().words): (note: Note) => boolean {
  const isLocked = lockCheck(words);
  return (note) => isLocked({ title: titleOf(note), body: note.raw === undefined ? note.body : wholeFile(note.raw), meta: note.meta });
}

export const holdsPrivateWord = (text: string): boolean => wordCheck(readPrivacy().words)(text);

function stampOf(root: string, path: string): string {
  const { mtimeMs, ctimeMs, size } = statSync(join(root, path));
  return `${mtimeMs}:${ctimeMs}:${size}`;
}

function checkAll(root: string, words: readonly string[]): Map<string, Checked> {
  const key = JSON.stringify([words]);
  const last = known.get(root);
  const before = last?.words === key ? last.notes : new Map<string, Checked>();
  const isLocked = lockedCheck([...words]);
  const check = (path: string): Checked => {
    const stamp = stampOf(root, path);
    const was = before.get(path);
    if (was?.stamp === stamp) return was;
    const note = readNote(root, path);
    return isLocked(note) ? { stamp, title: titleOf(note) } : { stamp };
  };
  const notes = new Map(notePaths(root).map((path) => [path, check(path)]));
  known.set(root, { words: key, notes });
  return notes;
}

export function lockedNotes(root: string, words: readonly string[] = readPrivacy().words): Map<string, string> {
  if (!words.length) return new Map();
  const notes = seeingAll(() => checkAll(root, words));
  return new Map([...notes].flatMap(([path, { title }]) => (title === undefined ? [] : [[path, title] as const])));
}

export function isLockedPath(root: string, path: string): boolean {
  const { words } = readPrivacy();
  if (!words.length || !path.endsWith(".md") || !existsSync(join(root, path))) return false;
  return lockedCheck(words)(seeingAll(() => readNote(root, path)));
}
