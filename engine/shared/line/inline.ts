import { escapeRegex } from "../regex/index.ts";

export interface InlineParts {
  due?: string;
  names: string[];
  rest: string;
}

const LEADING = /^\s*(\d{4}-\d{2}-\d{2})(?![\d-])/;
const TRAILING = /(?<![\d-])(\d{4}-\d{2}-\d{2})\s*$/;
const MENTION = /(?<![\p{L}\p{N}_.])@(\p{L}[\p{L}\p{N}'’_-]*)/gu;

function realDate(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const d = new Date(`${value}T12:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value ? undefined : value;
}

function without(text: string, due: string | undefined, names: string[]): string {
  const dated = due ? text.replace(LEADING.exec(text)?.[1] === due ? LEADING : TRAILING, "") : text;
  const wholeName = (name: string) =>
    new RegExp(`(?<![\\p{L}\\p{N}_.])@${escapeRegex(name)}(?!['’_-]*[\\p{L}\\p{N}])`, "gu");
  return names.reduce((shown, name) => shown.replace(wholeName(name), ""), dated);
}

export function inlineParts(text: string): InlineParts {
  const due = realDate(LEADING.exec(text)?.[1]) ?? realDate(TRAILING.exec(text)?.[1]);
  const names = [...new Set([...text.matchAll(MENTION)].map((m) => m[1]!.replace(/[-_'’]+$/, "")))];
  return { ...(due && { due }), names, rest: without(text, due, names) };
}
