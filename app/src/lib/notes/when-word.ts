import { addDays, nextWeekday, WEEKDAYS } from "@shared/todos/dates.ts";

const DAY_WORD =
  /\b(?:(mon|tue|tues|thu|thur|thurs|fri)(?:day|sday|rsday)?|(wed)nesday|(sat)urday|(sun)day)\b/i;

export function dayInText(text: string, now: string): string | null {
  const iso = text.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  if (iso?.[1]) return iso[1];
  if (/\btoday\b/i.test(text)) return now;
  if (/\btomorrow\b/i.test(text)) return addDays(now, 1);
  if (/\bnext week\b/i.test(text)) return nextWeekday(now, WEEKDAYS.indexOf("mon"));
  const hit = text.match(DAY_WORD);
  const word = (hit?.[1] ?? hit?.[2] ?? hit?.[3] ?? hit?.[4])?.slice(0, 3).toLowerCase();
  return word ? nextWeekday(now, WEEKDAYS.indexOf(word)) : null;
}
