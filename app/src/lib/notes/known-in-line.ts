import { inlineParts } from "@shared/line/index.ts";
import { extractLinks, type StoredNote } from "./model.ts";
import { isFiled } from "./capture.ts";
import { SUBJECT_TYPES } from "./types.ts";
import { splitWhen } from "./when.ts";

export interface KnownInLine {
  when?: string;
  into?: string;
}

function isSubject(n: StoredNote) {
  return isFiled(n) && SUBJECT_TYPES.includes(n.type ?? "");
}

function sameName(n: StoredNote, name: string) {
  const want = name.toLowerCase();
  const title = n.title.toLowerCase();
  return title === want || title.split(/\s+/)[0] === want;
}

function knownWhen(text: string, now: string): string | undefined {
  const preview = splitWhen(text, now).when;
  if (preview) return preview.due ?? preview.kind;
  return inlineParts(text).due;
}

function knownSubject(notes: StoredNote[], text: string, path: string): string | undefined {
  const subjects = notes.filter(isSubject);
  const linked = extractLinks(path, text).find((target) => subjects.some((n) => n.path === target));
  if (linked) return linked;
  for (const name of inlineParts(text).names) {
    const hits = subjects.filter((n) => sameName(n, name));
    if (hits.length === 1) return hits[0]!.path;
  }
  return undefined;
}

export function knownInLine(
  notes: StoredNote[],
  text: string,
  path: string,
  now: string,
): KnownInLine {
  if (!text.trim()) return {};
  const when = knownWhen(text, now);
  const into = knownSubject(notes, text, path);
  return { ...(when && { when }), ...(into && { into }) };
}
