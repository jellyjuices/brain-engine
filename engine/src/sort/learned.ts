import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { learnedLine, parseLearned, type Learned } from "../../shared/sort/index.ts";
import { writeAtomic } from "../core/files.ts";

export const LEARNED_FILE = ".sort-learned";

export function readLearned(root: string): Learned {
  const path = join(root, LEARNED_FILE);
  return parseLearned(existsSync(path) ? readFileSync(path, "utf8") : "");
}

export function learnMove(root: string, text: string, into: string): void {
  const learned = learnedLine(text, into);
  if (!learned) return;
  const path = join(root, LEARNED_FILE);
  const before = existsSync(path) ? readFileSync(path, "utf8") : "";
  const kept = before.split("\n").filter((line) => line && !line.startsWith(`${learned.key}\t`));
  writeAtomic(path, `${[...kept, learned.line].join("\n")}\n`);
}
