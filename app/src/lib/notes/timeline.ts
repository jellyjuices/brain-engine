import type { ChangeLine } from "@/lib/sync/changes-api.ts";

export interface TimelineLine extends ChangeLine {
  isNew: boolean;
}

export interface TimelineMonth {
  month: string;
  label: string;
  lines: TimelineLine[];
}

function monthLabel(monthKey: string) {
  const [year, month] = monthKey.split("-").map(Number);
  return new Intl.DateTimeFormat("en-CA", { month: "long", year: "numeric" }).format(
    new Date(year ?? 0, (month ?? 1) - 1, 15, 12),
  );
}

export function timelineMonths(lines: ChangeLine[]): TimelineMonth[] {
  if (lines.length === 0) return [];

  const firstYouIndex = lines.findIndex((l) => l.origin === "you");
  const isNewThreshold = firstYouIndex === -1 ? 0 : firstYouIndex;

  const months = new Map<string, TimelineLine[]>();
  const order: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    const monthKey = line.date.slice(0, 7);
    if (!months.has(monthKey)) {
      months.set(monthKey, []);
      order.push(monthKey);
    }
    const entry: TimelineLine = {
      date: line.date,
      text: line.text,
      path: line.path,
      origin: line.origin,
      isNew: i < isNewThreshold,
    };
    months.get(monthKey)!.push(entry);
  }

  return order.map((monthKey) => ({
    month: monthKey,
    label: monthLabel(monthKey),
    lines: months.get(monthKey)!,
  }));
}
