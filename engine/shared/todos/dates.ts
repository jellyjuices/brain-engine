const pad2 = (n: number) => String(n).padStart(2, "0");

export function isoDay(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export const WEEKDAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

const atNoon = (iso: string) => new Date(`${iso}T12:00:00`);

export function isRealDay(iso: string): boolean {
  return isoDay(atNoon(iso)) === iso;
}

export function addDays(iso: string, days: number): string {
  const date = atNoon(iso);
  date.setDate(date.getDate() + days);
  return isoDay(date);
}

export function nextWeekday(now: string, weekday: number): string {
  return addDays(now, (weekday - atNoon(now).getDay() + 7) % 7 || 7);
}
