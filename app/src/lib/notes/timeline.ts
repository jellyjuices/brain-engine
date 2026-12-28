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

export function lineParts(text: string): LineParts {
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

type DatedLine = Pick<ChangeLine, "date" | "text">;

export function rawLine(body: string, { date, text }: DatedLine): string | undefined {
  const start = `- ${date}${SEP}`;
  return body
    .split("\n")
    .find((line) => line.startsWith(start) && line.slice(start.length).trim() === text);
}

function swapLine(body: string, line: DatedLine, next: string[]): string | undefined {
  const raw = rawLine(body, line);
  if (raw === undefined) return undefined;
  const lines = body.split("\n");
  lines.splice(lines.indexOf(raw), 1, ...next);
  return lines.join("\n");
}

export function withoutLine(body: string, line: DatedLine): string | undefined {
  return swapLine(body, line, []);
}

export function withLineWords(
  body: string,
  line: DatedLine,
  words: string,
  date: string,
): string | undefined {
  const { head, marks } = lineParts(line.text);
  const [first = "", ...rest] = words.trim().split("\n");
  return swapLine(body, line, [
    `- ${date}${SEP}${[...head, first.trim(), ...marks].join(SEP)}`,
    ...rest.map((more) => (more.trim() ? `  ${more.trimEnd()}` : "")),
  ]);
}
