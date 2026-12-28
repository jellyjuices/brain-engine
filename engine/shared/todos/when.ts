import { addDays, isRealDay, isoDay, nextWeekday, WEEKDAYS } from "./dates.ts";

export interface When {
  kind: "today" | "date" | "someday" | "waiting" | "note";
  due?: string;
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_DAY = /^([a-z]{3})[a-z]*\.?\s+(\d{1,2})$/;
const LONGEST_WEEKDAY = "wednesday".length;
const PREFIX = /^\s*([\p{L}\d-]+):\s*(.+)$/su;

const pad = (n: number) => String(n).padStart(2, "0");

const onDay = (due: string): When | undefined => (isRealDay(due) ? { kind: "date", due } : undefined);

function named(word: string, now: string): When | undefined {
  if (word === "today") return { kind: "today", due: now };
  if (word === "tomorrow") return { kind: "date", due: addDays(now, 1) };
  if (word === "someday" || word === "waiting" || word === "note") return { kind: word };
  return undefined;
}

function monthDay(word: string, now: string): When | undefined {
  const [, name = "", day = ""] = MONTH_DAY.exec(word) ?? [];
  const month = MONTHS.indexOf(name) + 1;
  if (!month) return undefined;
  const year = Number(now.slice(0, 4));
  const inYear = (y: number) => `${y}-${pad(month)}-${pad(Number(day))}`;
  return onDay(inYear(year) < now ? inYear(year + 1) : inYear(year));
}

function weekday(word: string, now: string): When | undefined {
  const day = WEEKDAYS.indexOf(word.slice(0, 3));
  return day === -1 || word.length > LONGEST_WEEKDAY ? undefined : { kind: "date", due: nextWeekday(now, day) };
}

export function whenFrom(word: string, now: string): When | undefined {
  const w = word.trim().toLowerCase();
  if (ISO.test(w)) return onDay(w);
  return named(w, now) ?? monthDay(w, now) ?? weekday(w, now);
}

export function splitWhen(input: string, now = isoDay(new Date())): { when?: When; text: string } {
  const [, word = "", text = ""] = PREFIX.exec(input) ?? [];
  const when = word ? whenFrom(word, now) : undefined;
  return when ? { when, text: text.trim() } : { text: input.trim() };
}
