import { escapeRegex } from "../regex/index.ts";
import { fold } from "../search/fold.ts";
import { noteTags } from "../tags/index.ts";

const MIN_LETTERS = 2;
const MAX_LETTERS = 60;
const PART_OF_WORD = "[\\p{L}\\p{N}\\p{M}]";
const SPACE = /\s+/g;
const CURLY = /[‘’ʼ]/g;
const HAS_LETTER = /[\p{L}\p{N}]/u;
const NO_SPACES =
  /[\p{Script=Han}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}\p{scx=Hiragana}\p{scx=Katakana}]/u;

export interface WordedNote {
  title: string;
  body: string;
  meta: Record<string, unknown>;
}

const plain = (text: string): string => fold(text).replace(CURLY, "'");
const tidy = (word: string): string => word.trim().replace(SPACE, " ");

export function isPrivateWord(word: string): boolean {
  const { length } = [...tidy(word)];
  return length >= MIN_LETTERS && length <= MAX_LETTERS && HAS_LETTER.test(word);
}

export function uniqueWords(words: readonly string[]): string[] {
  const byPlain = new Map<string, string>();
  for (const word of words.map(tidy)) {
    if (!byPlain.has(plain(word))) byPlain.set(plain(word), word);
  }
  return [...byPlain.values()];
}

function wordPattern(word: string): string {
  const chars = [...word];
  const before = NO_SPACES.test(chars[0]!) ? "" : `(?<!${PART_OF_WORD})`;
  const after = NO_SPACES.test(chars.at(-1)!) ? "" : `(?!${PART_OF_WORD})`;
  return `${before}${word.split(" ").map(escapeRegex).join("\\s+")}${after}`;
}

export function wordCheck(words: readonly string[]): (text: string) => boolean {
  const known = words.map((word) => plain(tidy(word))).filter((word) => HAS_LETTER.test(word));
  if (!known.length) return () => false;
  const pattern = new RegExp(known.map(wordPattern).join("|"), "iu");
  return (text) => pattern.test(plain(text));
}

const listOf = (value: unknown): string[] => (Array.isArray(value) ? value : [value ?? ""]).map(String);

function checkedTexts({ title, body, meta }: WordedNote): string[] {
  const tags = noteTags(body, listOf(meta.tags)).map(({ word }) => word);
  const spacedTags = tags.map((tag) => tag.replace(/[-_]+/g, " "));
  return [title, body, ...listOf(meta.description), ...listOf(meta.aliases), ...tags, ...spacedTags];
}

export function lockCheck(words: readonly string[]): (note: WordedNote) => boolean {
  const holdsWord = wordCheck(words);
  return (note) => checkedTexts(note).some(holdsWord);
}
