import { readFileSync } from "node:fs";
import { join } from "node:path";
import { configDir } from "./home.ts";
import { writePrivate } from "./private-file.ts";

export interface Privacy {
  ai: boolean;
  words: string[];
  broken?: true;
}

export type PrivacyChange = Partial<Pick<Privacy, "ai" | "words">>;

export const AI_OFF = "AI is off";

export const privacyPath = () => join(configDir(), "privacy.json");

const noFile = (): Privacy => ({ ai: true, words: [] });
const brokenFile = (): Privacy => ({ ai: false, words: [], broken: true });

export const isWordList = (value: unknown): value is string[] => Array.isArray(value) && value.every((word) => typeof word === "string");

function parsed(text: string): Privacy {
  const { ai, words = [] } = JSON.parse(text) as Record<string, unknown>;
  return typeof ai === "boolean" && isWordList(words) ? { ai, words } : brokenFile();
}

export function readPrivacy(): Privacy {
  try {
    return parsed(readFileSync(privacyPath(), "utf8"));
  } catch (err) {
    return (err as NodeJS.ErrnoException).code === "ENOENT" ? noFile() : brokenFile();
  }
}

export const aiOn = () => readPrivacy().ai;

export function savePrivacy({ ai, words }: Privacy): Privacy {
  writePrivate(privacyPath(), `${JSON.stringify({ ai, words }, null, 2)}\n`);
  return { ai, words };
}
