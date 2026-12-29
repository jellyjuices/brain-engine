export interface Tag {
  slug: string;
  word: string;
}

interface TagSpot extends Tag {
  start: number;
  end: number;
}

export interface TaggedLine {
  at: number;
  text: string;
  tags: Tag[];
}

const SKIP = /`[^`]*`|\[\[[^\]]*\]\]|!?\[[^\]]*\]\([^)]*\)|<[^>\s]+>|\b[a-z][a-z0-9+.-]*:\/\/\S+|\bwww\.\S+/gi;
const TAG = /(^|[^\p{L}\p{N}_&/#])#(?=[\p{N}_-]*\p{L})([\p{L}\p{N}][\p{L}\p{N}_-]*)/gu;
const WORD = /^(?=[\p{N}_-]*\p{L})[\p{L}\p{N}][\p{L}\p{N}_-]*$/u;
const HEADING = /^\s{0,3}#{1,6}(\s|$)/;
const FENCE = /^\s{0,3}(```|~~~)/;

const isHeading = (line: string) => HEADING.test(line);

export const isListItem = (line: string) => /^\s*([-*+]|\d+[.)])\s/.test(line);

export function tagWord(typed: string): string {
  return typed.trim().replace(/^#+/, "").trim().replace(/\s+/g, "-").replace(/[-_]+$/, "");
}

export const tagSlug = (typed: string) => tagWord(typed).toLowerCase();

const SYSTEM = new Set(["intake", "reference"]);

export const isSystemTag = (tag: string) => SYSTEM.has(tagSlug(tag));

const isHexColour = (word: string) => [3, 4, 6, 8].includes(word.length) && /^[0-9a-f]+$/i.test(word) && /\d/.test(word);

export const isTagWord = (typed: string) => WORD.test(tagWord(typed)) && !isHexColour(tagWord(typed));

const blank = (line: string) => line.replace(SKIP, (m) => " ".repeat(m.length));

export function tagSpots(line: string): TagSpot[] {
  if (isHeading(line)) return [];
  const out: TagSpot[] = [];
  for (const m of blank(line).matchAll(TAG)) {
    const word = (m[2] ?? "").replace(/[-_]+$/, "");
    if (isHexColour(word)) continue;
    const start = (m.index ?? 0) + (m[1] ?? "").length;
    out.push({ slug: word.toLowerCase(), word, start, end: start + 1 + word.length });
  }
  return out;
}

export function onceEach(tags: Tag[]): Tag[] {
  const seen = new Map<string, Tag>();
  for (const t of tags) if (!seen.has(t.slug)) seen.set(t.slug, { slug: t.slug, word: t.word });
  return [...seen.values()];
}

export const tagsInLine = (line: string): Tag[] => onceEach(tagSpots(line));

export function taggableLines(body: string): TaggedLine[] {
  const out: TaggedLine[] = [];
  let fenced = false;
  body.split("\n").forEach((text, at) => {
    if (FENCE.test(text)) fenced = !fenced;
    else if (!fenced) out.push({ at, text, tags: tagsInLine(text) });
  });
  return out;
}

export const tagsInBody = (body: string): Tag[] => onceEach(taggableLines(body).flatMap((l) => l.tags));
