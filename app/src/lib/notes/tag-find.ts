import { isLocked } from "./locks.ts";
import type { StoredNote } from "./model.ts";
import {
  isTagWord,
  isListItem,
  noteTags,
  tagSlug,
  taggableLines,
  tagUses,
} from "@shared/tags/index.ts";

export interface TagLine {
  path: string;
  title: string;
  text: string;
  at: number;
}

export interface TagFind {
  notes: StoredNote[];
  lines: TagLine[];
}

export function isTagSearch(q: string): boolean {
  return q.startsWith("#") && isTagWord(q);
}

const LIST_MARK_RE = /^\s*([-*+]|\d+[.)])\s+(\[.\]\s+)?/;

export function tagFind(notes: readonly StoredNote[], typed: string): TagFind {
  const slug = tagSlug(typed);
  const matchingNotes: StoredNote[] = [];
  for (const n of notes) {
    const tagsOf = isLocked(n) ? tagUses : noteTags;
    if (tagsOf(n.body, n.tags).some((t) => t.slug === slug)) {
      matchingNotes.push(n);
    }
  }
  const sortedNotes = matchingNotes
    .slice()
    .sort((a: StoredNote, b: StoredNote) => a.title.localeCompare(b.title));
  const lines: TagLine[] = [];
  const openNotes = notes
    .filter((n) => !isLocked(n))
    .sort((a, b) => a.title.localeCompare(b.title));
  for (const n of openNotes) {
    const tagged = taggableLines(n.body);
    for (const l of tagged) {
      if (!isListItem(l.text)) continue;
      if (!l.tags.some((t) => t.slug === slug)) continue;
      const text = l.text.replace(LIST_MARK_RE, "").trim();
      lines.push({ path: n.path, title: n.title, text, at: l.at });
    }
  }
  return { notes: sortedNotes, lines };
}
