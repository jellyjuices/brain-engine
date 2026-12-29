import { copy } from "@/content/index.ts";
import { lockCheck, wordCheck } from "@shared/locked/index.ts";
import type { StoredNote } from "./model.ts";

type PrivateWords = readonly string[] | null;

export interface ShownName {
  title: string;
  locked?: true;
}

export function hasNoFields(note: StoredNote): boolean {
  return Object.keys(note.meta).length === 0;
}

function locksFor(words: PrivateWords) {
  const known = new WeakMap<StoredNote, boolean>();
  const holdsWord = wordCheck(words ?? []);
  const isPrivate = lockCheck(words ?? []);

  function check(note: StoredNote): boolean {
    if (note.locked && (words === null || hasNoFields(note))) return true;
    const { title, body, description, tags } = note;
    return isPrivate({ title, body, meta: { ...note.meta, description, tags } });
  }

  function isLocked(note: StoredNote): boolean {
    if (words?.length === 0) return false;
    const was = known.get(note);
    if (was !== undefined) return was;
    const now = check(note);
    known.set(note, now);
    return now;
  }

  return { words, holdsWord, isLocked };
}

let locks = locksFor(null);

export function privateWords(): PrivateWords {
  return locks.words;
}

export function setPrivateWords(words: PrivateWords): boolean {
  if (JSON.stringify(words) === JSON.stringify(locks.words)) return false;
  locks = locksFor(words);
  return true;
}

export function isLocked(note: StoredNote): boolean {
  return locks.isLocked(note);
}

export function isLockedAt(notes: readonly StoredNote[], path: string): boolean {
  const note = notes.find((one) => one.path === path);
  return !!note && isLocked(note);
}

export function lockedCount(notes: readonly StoredNote[]): number {
  return notes.filter(isLocked).length;
}

export function shownTitle(title: string): string {
  return locks.holdsWord(title) ? copy.privacy.locked.hiddenTitle : title;
}

export function shownName(note: StoredNote): ShownName {
  if (!isLocked(note)) return { title: note.title };
  const isUnread = locks.words === null;
  const title = isUnread ? copy.privacy.locked.hiddenTitle : shownTitle(note.title);
  return { title, locked: true };
}

export function shownAs(note: StoredNote): ShownName & { description: string } {
  const name = shownName(note);
  return { ...name, description: name.locked ? "" : note.description };
}
