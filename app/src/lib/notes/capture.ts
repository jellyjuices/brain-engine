import { isCapture } from "@shared/inbox/index.ts";
import { noteTags } from "@shared/tags/index.ts";
import { addedDay } from "./inbox-days.ts";
import { isLive, type StoredNote } from "./model.ts";
import { splitWhen } from "./when.ts";

export function shareToText(params: URLSearchParams): string {
  const parts = ["title", "text", "url"].map((k) => params.get(k)?.trim() ?? "").filter(Boolean);
  return parts.filter((p, i) => parts.indexOf(p) === i).join("\n");
}

export function setWhenWord(text: string, word: string): string {
  const body = splitWhen(text).when
    ? text.replace(/^\s*[\p{L}\d-]+:\s*/u, "")
    : text.replace(/^\s+/, "");
  return word ? `${word}: ${body}` : body;
}

const counted = new WeakMap<StoredNote[], string[]>();

function countTags(notes: StoredNote[]): string[] {
  const uses = new Map<string, { word: string; count: number }>();
  for (const tag of notes.flatMap((note) => noteTags(note.body, note.tags))) {
    const use = uses.get(tag.slug) ?? { word: tag.word, count: 0 };
    uses.set(tag.slug, { ...use, count: use.count + 1 });
  }
  return [...uses.values()]
    .sort((a, b) => b.count - a.count || a.word.localeCompare(b.word))
    .map((use) => use.word);
}

export function tagsInUse(notes: StoredNote[]): string[] {
  const tags = counted.get(notes) ?? countTags(notes);
  counted.set(notes, tags);
  return tags;
}

export function clip(text: string, max = 40): string {
  const letters = Array.from(new Intl.Segmenter().segment(text), (part) => part.segment);
  return letters.length > max
    ? `${letters
        .slice(0, max - 1)
        .join("")
        .trimEnd()}…`
    : text;
}

export function isFiled(n: StoredNote): boolean {
  return isLive(n) && !n.path.startsWith("inbox/") && n.type !== "Capture";
}

const DATED = /^\d{4}-\d{2}-\d{2}/;

function createdOf(n: StoredNote): string | undefined {
  const { created } = n.meta;
  if (typeof created !== "string" || !DATED.test(created)) return undefined;
  return Number.isNaN(Date.parse(created)) ? undefined : created;
}

export function addedAt(n: StoredNote): { at: string; day: string } {
  const at = createdOf(n) ?? n.modified;
  const added = addedDay(at);
  return { at, day: n.modified && added > n.modified ? addedDay(n.modified) : added };
}

export function inboxItems(notes: StoredNote[]): StoredNote[] {
  return notes
    .filter((n) => isCapture({ path: n.path, status: n.status }))
    .sort((a, b) => addedAt(b).at.localeCompare(addedAt(a).at));
}

export function inboxText(n: StoredNote): string {
  const text = n.body
    .replace(/^#+\s*/gm, "")
    .replace(/\s+/g, " ")
    .trim();
  return text || n.title;
}

export function inboxDay(n: StoredNote): { text: string; day?: string } {
  const text = inboxText(n);
  const kept = typeof n.meta.day === "string" ? n.meta.day : undefined;
  if (kept) return { text, day: kept };
  const prefixed = splitWhen(text);
  const day = /^\d{4}-\d{2}-\d{2}:/.test(text) ? prefixed.when?.due : undefined;
  return day ? { text: prefixed.text, day } : { text };
}

export function mentionName(n: { title: string; type?: string }): string {
  return n.type === "Person" ? n.title.split(/[\s,]+/)[0]! : n.title.split(",")[0]!;
}
