import { sortWords } from "./words.ts";

export type Learned = ReadonlyMap<string, string>;

function learnKey(text: string): string {
  return [...new Set(sortWords(text))].sort().join(" ");
}

export function learnedLine(text: string, into: string): { key: string; line: string } | null {
  const key = learnKey(text);
  return key ? { key, line: `${key}\t${into}` } : null;
}

export function parseLearned(file: string): Learned {
  const out = new Map<string, string>();
  for (const line of file.split("\n")) {
    const [key, into] = line.split("\t");
    if (key && into) out.set(key, into);
  }
  return out;
}

export function learnedHome(text: string, learned: Learned): string | null {
  const key = learnKey(text);
  return (key && learned.get(key)) || null;
}
