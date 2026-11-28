import { isListItem, onceEach, tagSlug, tagWord, taggableLines, type Tag, type TaggedLine } from "./read.ts";

export interface TagUse extends Tag {
  line: number;
}

export const noteLines = (body: string): TaggedLine[] => taggableLines(body).filter((l) => !isListItem(l.text));

export function noteTags(body: string, metaTags: string[] = []): Tag[] {
  const own = metaTags.map((t) => ({ slug: tagSlug(t), word: tagWord(t) })).filter((t) => t.slug);
  return onceEach([...own, ...noteLines(body).flatMap((l) => l.tags)]);
}

export function tagUses(body: string, metaTags: string[] = []): TagUse[] {
  const items = taggableLines(body).filter((l) => isListItem(l.text));
  return [...noteTags(body, metaTags).map((t) => ({ ...t, line: 0 })), ...items.flatMap((l) => l.tags.map((t) => ({ ...t, line: l.at + 1 })))];
}
