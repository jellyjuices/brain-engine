import { inlineParts, type Outcome } from "../line/index.ts";
import { addDays, isDay, WEEKDAYS } from "./dates.ts";

export type When = { kind: Outcome | "date" | "note"; due?: string };

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const WEEKDAY = /^(sun|mon|tue|wed|thu|fri|sat)(?:s|r|rs|day|sday|nesday|rsday|urday)?$/;
const DAY_WORD =
  /(?<![\p{L}\p{N}_'’-])(today|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday)(?![\p{L}\p{N}_'’-])/iu;

function isoWhen(word: string): { due: string; label: string } {
  if (!isDay(word)) throw new Error(`There is no ${word}.`);
  return { due: word, label: word };
}

export function parseWhen(when: string, now: string): { due?: string; outcome?: Outcome; label: string } {
  const word = when.trim().toLowerCase();
  if (word === "today") return { due: now, label: "today" };
  if (word === "tomorrow") return { due: addDays(now, 1), label: "tomorrow" };
  if (word === "someday") return { outcome: "someday", label: "someday" };
  if (word === "waiting") return { outcome: "waiting", label: "waiting on someone" };
  if (/^\d{4}-\d{2}-\d{2}$/.test(word)) return isoWhen(word);
  const md = word.match(/^([a-z]{3})[a-z]*\.?\s+(\d{1,2})$/);
  const mi = md ? MONTHS.indexOf(md[1]!) : -1;
  if (md && mi !== -1) {
    const day = Number(md[2]);
    const pad = (n: number) => String(n).padStart(2, "0");
    const year = Number(now.slice(0, 4));
    let due = `${year}-${pad(mi + 1)}-${pad(day)}`;
    if (due < now) due = `${year + 1}-${pad(mi + 1)}-${pad(day)}`;
    if (new Date(`${due}T12:00:00`).getDate() !== day) throw new Error(`There is no ${md[1]} ${day}.`);
    return { due, label: due };
  }
  const day = WEEKDAYS.indexOf(WEEKDAY.exec(word)?.[1] ?? "");
  if (day !== -1) {
    const dow = new Date(`${now}T12:00:00`).getDay();
    const due = addDays(now, ((day - dow + 7) % 7) || 7);
    return { due, label: due };
  }
  throw new Error(`Say when: today, tomorrow, a weekday, nov 20, YYYY-MM-DD, someday or waiting. Not "${when}".`);
}

export function whenFrom(word: string, now: string): When | undefined {
  const w = word.trim().toLowerCase();
  if (w === "note") return { kind: "note" };
  try {
    const when = parseWhen(w, now);
    return { kind: when.outcome ?? (w === "today" ? "today" : "date"), due: when.due };
  } catch {
    return undefined;
  }
}

export function splitPrefix(input: string, now: string): { when?: When; text: string } {
  const match = input.match(/^\s*([\p{L}\d-]+):\s*(.+)$/su);
  const when = match ? whenFrom(match[1]!, now) : undefined;
  return when ? { when, text: match![2]!.trim() } : { text: input.trim() };
}

function typedDue(text: string, now: string): string | undefined {
  const iso = inlineParts(text).due;
  if (iso) return iso;
  const word = DAY_WORD.exec(text)?.[1];
  return word ? parseWhen(word, now).due : undefined;
}

export function datedTodo(text: string, { kind, due }: When, now: string): { text: string; due?: string; outcome?: Outcome } | undefined {
  if (kind === "note") return undefined;
  if (kind === "date") return { text, due: due ?? typedDue(text, now) };
  return { text, due: kind === "today" ? due : undefined, outcome: kind };
}
