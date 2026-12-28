import { isRealDay } from "../todos/dates.ts";

export interface InlineParts {
  due?: string;
  names: string[];
  text: string;
}

const LEADING = /^\s*(\d{4}-\d{2}-\d{2})(?![\d-])/;
const TRAILING = /(?<![\d-])(\d{4}-\d{2}-\d{2})\s*$/;
const MENTION = /(?<![\p{L}\p{N}_.])@(\p{L}[\p{L}\p{N}'’_-]*)/gu;
const NAME_END = /[-_'’]+$/;

function withoutDate(text: string): { due?: string; rest: string } {
  for (const place of [LEADING, TRAILING]) {
    const due = place.exec(text)?.[1];
    if (due && isRealDay(due)) return { due, rest: text.replace(place, "") };
  }
  return { rest: text };
}

export function inlineParts(text: string): InlineParts {
  const { due, rest } = withoutDate(text);
  const names = new Set<string>();
  const words = rest.replace(MENTION, (_, typed: string) => {
    const name = typed.replace(NAME_END, "");
    names.add(name);
    return typed.slice(name.length);
  });
  return { ...(due && { due }), names: [...names], text: words.replace(/\s+/g, " ").trim() };
}
