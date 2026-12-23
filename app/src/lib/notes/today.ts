import { isPriority, type Priority } from "@shared/line/index.ts";
import { type DayGroup, dayOrder, decideByOf, groupOf } from "@shared/todos/index.ts";
import { allLoops, todoRef } from "./todos.ts";
import { eventDue, isArchived, isLive, type StoredNote } from "./model.ts";
import { copy } from "@/content/index.ts";

export const GROUPS: { id: DayGroup; label: string }[] = [
  { id: "overdue", label: copy.today.overdue },
  { id: "today", label: copy.common.today },
  { id: "waiting", label: copy.common.waitingOnSomeone },
];

export interface TodayItem {
  group: DayGroup;
  kind: "todo" | "event";
  text: string;
  path: string;
  subject: string;
  due?: string;
  every?: string;
  priority?: Priority;
  ref: string;
}

const DECISION = "decision" as TodayItem["kind"];

export interface TodayData {
  date: string;
  items: TodayItem[];
  doneToday: number;
}

function todoItems(notes: StoredNote[], now: string): TodayItem[] {
  return allLoops(notes, { done: false }).flatMap((l) => {
    const group = groupOf(l.due, l.outcome, now);
    if (!group) return [];
    return {
      group,
      kind: "todo",
      text: l.text,
      path: l.path,
      subject: l.noteTitle,
      ...(l.due && { due: l.due }),
      ...(l.every && { every: l.every }),
      ...(l.priority && { priority: l.priority }),
      ref: todoRef(l.path, l.text),
    };
  });
}

function decisionItems(notes: StoredNote[], now: string): TodayItem[] {
  return notes.filter(isLive).flatMap((n) => {
    const decide = decideByOf(n.type, n.meta, n.title);
    const group = decide && groupOf(decide.due, undefined, now);
    if (!group) return [];
    const ref = todoRef(n.path, decide.text);
    return { group, kind: DECISION, ...decide, path: n.path, subject: n.title, ref };
  });
}

function eventItems(notes: StoredNote[], now: string): TodayItem[] {
  return notes.flatMap((n) => {
    const due = eventDue(n);
    if (!due || isArchived(n)) return [];
    const group = groupOf(due, undefined, now);
    if (!group) return [];
    return {
      group,
      kind: "event",
      text: n.title,
      path: n.path,
      subject: n.title,
      due,
      ref: n.path,
    };
  });
}

export function computeToday(notes: StoredNote[], now: string): TodayData {
  const raw = [todoItems, decisionItems, eventItems].flatMap((read) => read(notes, now));
  const doneToday = allLoops(notes, { done: true }).filter(
    (l) => !l.dropped && l.doneAt === now,
  ).length;
  return { date: now, items: raw.sort(dayOrder(now)), doneToday };
}

export function fromServer(data: unknown): { date: string; items: TodayItem[] } | null {
  const d = data as { date?: unknown; items?: unknown };
  if (typeof d?.date !== "string" || !Array.isArray(d.items)) return null;
  const items = (d.items as Record<string, unknown>[]).map((x) => ({
    group: x.group as DayGroup,
    kind: x.kind as "todo" | "event",
    text: String(x.text),
    path: String(x.path),
    subject: String(x.subject),
    ...(typeof x.due === "string" && { due: x.due }),
    ...(typeof x.every === "string" && { every: x.every }),
    ...(typeof x.priority === "string" && isPriority(x.priority) && { priority: x.priority }),
    ref: String(x.ref),
  }));
  return { date: d.date, items: items.sort(dayOrder(d.date)) };
}
