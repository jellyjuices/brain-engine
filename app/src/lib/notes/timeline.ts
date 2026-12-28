import type { Answer, AnswerNote } from "@/lib/sync/answers-api.ts";
import type { ChangeLine } from "@/lib/sync/changes-api.ts";

export interface TimelineLine extends ChangeLine {
  isNew: boolean;
}

interface MonthGroup<T> {
  month: string;
  label: string;
  items: T[];
}

interface NoteAnswer extends Answer {
  path: string;
  title: string;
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

export function groupByMonth<T>(items: T[], dateOf: (item: T) => string): MonthGroup<T>[] {
  const months = new Map<string, T[]>();
  for (const item of items) {
    const month = dateOf(item).slice(0, 7);
    months.set(month, [...(months.get(month) ?? []), item]);
  }
  return [...months].map(([month, inMonth]) => ({
    month,
    label: monthLabel(month),
    items: inMonth,
  }));
}

export function timelineMonths(lines: ChangeLine[]): TimelineMonth[] {
  const firstYouIndex = lines.findIndex((l) => l.origin === "you");
  const marked = lines.map(({ date, text, path, origin }, i): TimelineLine => ({
    date,
    text,
    path,
    origin,
    isNew: i < firstYouIndex,
  }));
  return groupByMonth(marked, (line) => line.date).map(({ month, label, items }) => ({
    month,
    label,
    lines: items,
  }));
}

export function answerMonths(notes: AnswerNote[]): MonthGroup<NoteAnswer>[] {
  const answers = notes
    .flatMap(({ path, title, answers: inNote }) =>
      inNote.map((answer): NoteAnswer => ({ path, title, ...answer })),
    )
    .sort((a, b) => b.newest.date.localeCompare(a.newest.date));
  return groupByMonth(answers, ({ newest }) => newest.date);
}
