import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { wordCheck } from "../../shared/locked/index.ts";
import { lockedThen } from "./locked-log.ts";
import { readLog } from "./log.ts";
import { LOG_FILE } from "./notes.ts";

interface Known {
  key: string;
  paths: string[];
}

const known = new Map<string, Known>();

function lockedInLog(root: string, words: readonly string[]): string[] {
  const log = statSync(join(root, LOG_FILE), { throwIfNoEntry: false });
  if (!log || !words.length) return [];
  const key = JSON.stringify([log.size, log.mtimeMs, words]);
  const last = known.get(root);
  if (last?.key === key) return last.paths;
  const check = { hasWords: true, holdsWord: wordCheck(words) };
  const paths = [...new Set(readLog(root).flatMap((entry) => lockedThen(check, entry)))].filter((path) => path.endsWith(".md"));
  known.set(root, { key, paths });
  return paths;
}

export const goneLocked = (root: string, words: readonly string[]): string[] => lockedInLog(root, words).filter((path) => !existsSync(join(root, path)));
