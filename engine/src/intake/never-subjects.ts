import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { writeAtomic } from "../core/files.ts";
import { changeFiles } from "../core/log.ts";

export const NEVER_PATH = ".brain/never-subjects.txt";

export const wordKey = (word: string) =>
  word.normalize("NFC").trim().replace(/\s+/g, " ").replace(/’/g, "'").toLowerCase();

function readList(root: string): string {
  const full = join(root, NEVER_PATH);
  return existsSync(full) ? readFileSync(full, "utf8") : "";
}

export function neverSubjects(root: string): Set<string> {
  return new Set(readList(root).split("\n").map(wordKey).filter(Boolean));
}

export function addNeverSubject(root: string, word: string): void {
  if (neverSubjects(root).has(wordKey(word))) return;
  const text = readList(root);
  const full = join(root, NEVER_PATH);
  changeFiles(root, [NEVER_PATH], `intake: ${word} is not a subject`, () => {
    mkdirSync(dirname(full), { recursive: true });
    writeAtomic(full, `${text}${text && !text.endsWith("\n") ? "\n" : ""}${word.trim()}\n`);
  });
}
