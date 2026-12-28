import { parseToken, SEP } from "@shared/line/index.ts";
import { plainLine } from "@shared/search/index.ts";
import type { ChangeLine } from "@/lib/sync/changes-api.ts";

export interface TimelineLine extends ChangeLine {
  isNew: boolean;
}

export interface TimelineMonth {
  month: string;
  label: string;
  lines: TimelineLine[];
}

const HEAD = /^(feeling|open|done \d{4}-\d{2}-\d{2})$/;

function monthLabel(monthKey: string) {
  const [year, month] = monthKey.split("-").map(Number);
  return new Intl.DateTimeFormat("en-CA", { month: "long", year: "numeric" }).format(
    new Date(year ?? 0, (month ?? 1) - 1, 15, 12),
  );
}

export function timelineMonths(lines: ChangeLine[], after: number): TimelineMonth[] {
  const months = new Map<string, TimelineLine[]>();
  lines.forEach((line, i) => {
    const month = line.date.slice(0, 7);
    months.set(month, [...(months.get(month) ?? []), { ...line, isNew: i < after }]);
  });
  return [...months].map(([month, found]) => ({ month, label: monthLabel(month), lines: found }));
}

function isMark(part: string) {
  const token = parseToken(part.trim());
  return token !== null && !("raw" in token);
}

interface LineParts {
  head: string[];
  words: string;
  marks: string[];
}

function lineParts(text: string): LineParts {
  const parts = text.split(SEP);
  const start = parts.length > 1 && HEAD.test(parts[0]!) ? 1 : 0;
  let end = parts.length;
  while (end > start + 1 && isMark(parts[end - 1]!)) end -= 1;
  return {
    head: parts.slice(0, start),
    words: parts.slice(start, end).join(SEP),
    marks: parts.slice(end),
  };
}

export function lineTitle(text: string): string {
  return plainLine(lineParts(text).words);
}
