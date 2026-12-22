import { niceDate } from "@/lib/notes/model.ts";

export const TODAY = "2026-12-22";
export const TOMORROW = "2026-12-23";

function monthsApart(day: string) {
  const [year = 0, month = 0] = day.split("-").map(Number);
  const [thisYear = 0, thisMonth = 0] = TODAY.split("-").map(Number);
  return Math.abs((year - thisYear) * 12 + month - thisMonth);
}

export function newId() {
  return `new-${Math.random().toString(36).slice(2)}`;
}

export function dayLabel(day: string) {
  return monthsApart(day) < 12 ? niceDate(day) : `${niceDate(day)}, ${day.slice(0, 4)}`;
}

export function monthsAhead(count: number) {
  const day = new Date(`${TODAY}T12:00:00`);
  day.setMonth(day.getMonth() + count);
  return day.toISOString().slice(0, 10);
}
