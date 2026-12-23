import { isoDay } from "@shared/todos/dates.ts";
import { addDays, niceDate } from "./model.ts";
import type { InboxRow } from "./found-rows.ts";
import { copy } from "@/content/index.ts";

export interface InboxDay {
  day: string;
  label: string;
  rows: InboxRow[];
}

const WEEKDAY = new Intl.DateTimeFormat("en-CA", { weekday: "long" });

export function addedDay(at: string): string {
  return at.length > 10 ? isoDay(new Date(at)) : at;
}

export function inboxDayLabel(day: string, now: string): string {
  if (day === now) return copy.common.today;
  if (day === addDays(now, -1)) return copy.common.yesterday;
  if (day >= addDays(now, -6) && day < now) return WEEKDAY.format(new Date(`${day}T12:00:00`));
  return niceDate(day);
}

export function byAddedDay(rows: InboxRow[], now: string): InboxDay[] {
  const dated = rows
    .map((row) => ({ row, day: (row.kind === "capture" && row.day) || addedDay(row.at) }))
    .sort((a, b) => b.day.localeCompare(a.day));
  const days: InboxDay[] = [];
  for (const { row, day } of dated) {
    const last = days.at(-1);
    if (last?.day === day) last.rows.push(row);
    else days.push({ day, label: inboxDayLabel(day, now), rows: [row] });
  }
  return days;
}
