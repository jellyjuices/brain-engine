import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import type { SortGuess } from "../../shared/sort/index.ts";
import type { Embedder } from "../core/embed.ts";
import type { Note } from "../core/notes.ts";
import { aiOn } from "../core/privacy.ts";
import { guessFor, isLiveSubject } from "./guess.ts";
import { LEARNED_FILE } from "./learned.ts";

const LIMIT = 500;

interface Kept {
  stamp: string;
  guess: SortGuess;
}

const kept = new Map<string, Kept>();
const subjectStamps = new WeakMap<readonly Note[], string>();

function lessonsStamp(root: string): number {
  const path = join(root, LEARNED_FILE);
  return existsSync(path) ? statSync(path).mtimeMs : 0;
}

function subjectsStamp(notes: readonly Note[]): string {
  const known = subjectStamps.get(notes);
  if (known !== undefined) return known;
  const stamp = notes
    .filter(isLiveSubject)
    .map((n) => `${n.path}@${n.mtime}`)
    .join(",");
  subjectStamps.set(notes, stamp);
  return stamp;
}

function keep(key: string, value: Kept) {
  kept.delete(key);
  kept.set(key, value);
  const oldest = kept.keys().next().value;
  if (kept.size > LIMIT && oldest !== undefined) kept.delete(oldest);
}

export async function cachedGuess(
  root: string,
  notes: readonly Note[],
  capture: Note,
  text: string,
  embedder: Embedder | null,
): Promise<SortGuess> {
  const key = `${root}\n${capture.path}`;
  const stamp = [capture.mtime, lessonsStamp(root), subjectsStamp(notes)].join("|");
  const hit = kept.get(key);
  if (hit?.stamp === stamp && aiOn()) return hit.guess;
  const guess = await guessFor(root, notes, text, embedder);
  if (embedder) keep(key, { stamp, guess });
  return guess;
}
