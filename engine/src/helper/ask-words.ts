import { tokenize } from "../../shared/search/index.ts";

const MIN_WORD = 3;
const MIN_STEM = 4;
const MAX_ENDING = 2;
const MIN_SHARE = 0.5;

export interface Scored<T> {
  item: T;
  text: string;
  date: string | null;
}

export const questionWords = (question: string): string[] => tokenize(question).filter((word) => word.length >= MIN_WORD || !/^[a-z]+$/.test(word));

function sameWord(a: string, b: string): boolean {
  if (a === b) return true;
  const [short, long] = a.length < b.length ? [a, b] : [b, a];
  return short.length >= MIN_STEM && long.length - short.length <= MAX_ENDING && long.startsWith(short);
}

export function wordsIn(text: string, words: readonly string[]): string[] {
  const tokens = tokenize(text);
  return words.filter((word) => tokens.some((token) => sameWord(token, word)));
}

export function bestByWords<T>(rows: readonly Scored<T>[], words: readonly string[], limit: number): T[] {
  const found = rows.map((row) => ({ row, has: wordsIn(row.text, words) })).filter(({ has }) => has.length > 0);
  const uses = new Map(words.map((word) => [word, found.filter(({ has }) => has.includes(word)).length]));
  const weigh = (word: string) => Math.log(1 + rows.length / (uses.get(word) || 1));
  const scored = found.map(({ row, has }) => ({ row, score: has.reduce((sum, word) => sum + weigh(word), 0) }));
  const top = Math.max(0, ...scored.map((s) => s.score));
  return scored
    .filter((s) => s.score >= top * MIN_SHARE)
    .sort((a, b) => b.score - a.score || (b.row.date ?? "").localeCompare(a.row.date ?? ""))
    .slice(0, limit)
    .map((s) => s.row.item);
}
