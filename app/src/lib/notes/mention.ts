import { isTagQuery, isTagWord, tagSlug } from "@shared/tags/index.ts";
import { quickChoices } from "./due.ts";
import { referenceText } from "./insert.ts";
import { isLive, type StoredNote } from "./model.ts";
import { isPickable, SUBJECT_TYPES } from "./types.ts";

export type TriggerKind = "mention" | "tag";

export interface Trigger {
  kind: TriggerKind;
  start: number;
  query: string;
}

export interface Suggestion {
  key: string;
  kind: "subject" | "date" | "tag";
  type?: string;
  title: string;
  sub?: string;
  value: string;
}

const REACH = 40;
const LIMIT = 6;
const MENTION_QUERY = /^(?! )(?!.* {2})[^\n@#]*$/;

function inChain(value: string, at: number): boolean {
  let start = at;
  while (start > 0 && !/\s/.test(value[start - 1]!)) start--;
  return /^[@#]/.test(value.slice(start, at));
}

export function findTrigger(value: string, caret: number): Trigger | null {
  for (let i = caret - 1; i >= Math.max(0, caret - REACH); i--) {
    const ch = value[i];
    if (ch === "\n") return null;
    if (ch !== "@" && ch !== "#") continue;
    const prev = value[i - 1];
    if (prev !== undefined && !/\s/.test(prev) && !inChain(value, i)) return null;
    const query = value.slice(i + 1, caret);
    const kind: TriggerKind = ch === "@" ? "mention" : "tag";
    const fits = kind === "tag" ? isTagQuery(query) : MENTION_QUERY.test(query);
    return fits ? { kind, start: i, query } : null;
  }
  return null;
}

function matches(text: string, query: string) {
  return text.toLowerCase().includes(query.toLowerCase());
}

function startsFirst(query: string) {
  const q = query.toLowerCase();
  return (a: string, b: string) =>
    Number(!a.toLowerCase().startsWith(q)) - Number(!b.toLowerCase().startsWith(q)) ||
    a.localeCompare(b);
}

export function mentionSuggestions(
  notes: StoredNote[],
  from: string,
  now: string,
  query: string,
  kinds: readonly string[] | null = SUBJECT_TYPES,
): Suggestion[] {
  const order = startsFirst(query);
  const subjects: Suggestion[] = notes
    .filter(
      (n) =>
        (kinds === null ||
          kinds.includes(n.type ?? "") ||
          (kinds === SUBJECT_TYPES && isPickable(n))) &&
        isLive(n) &&
        n.path !== from &&
        matches(n.title, query),
    )
    .sort((a, b) => order(a.title, b.title))
    .slice(0, LIMIT)
    .map((n) => ({
      key: n.path,
      kind: "subject",
      type: n.type,
      title: n.title,
      sub: n.type,
      value: referenceText(from, n).text,
    }));
  return [...subjects, ...dateSuggestions(now, query)].slice(0, LIMIT);
}

export function dateSuggestions(now: string, query = ""): Suggestion[] {
  return quickChoices(now, ["today", "tomorrow", "friday", "nextWeek"])
    .filter((c) => matches(c.label, query))
    .map((c) => {
      const iso = c.value === "today" ? now : c.value;
      return { key: `date:${c.id}`, kind: "date", title: c.label, sub: c.sub, value: iso };
    });
}

export function tagSuggestions(known: string[], taken: string[], query: string): Suggestion[] {
  const found = known
    .filter((t) => !taken.includes(t) && matches(t, query))
    .sort(startsFirst(query));
  const slug = tagSlug(query);
  const fresh = !found.length && isTagWord(query) && !taken.some((t) => tagSlug(t) === slug);
  return (fresh ? [slug] : found)
    .slice(0, LIMIT)
    .map((t) => ({ key: `tag:${t}`, kind: "tag", title: `#${t}`, value: t }));
}

export function replaceTrigger(value: string, trigger: Trigger, caret: number, text: string) {
  const before = value.slice(0, trigger.start);
  const rest = value.slice(caret);
  const after = !text && /\s$/.test(before) && rest.startsWith(" ") ? rest.slice(1) : rest;
  const gap = text && !/^\s/.test(after) ? " " : "";
  const add = text + gap;
  return { value: before + add + after, caret: before.length + add.length };
}
