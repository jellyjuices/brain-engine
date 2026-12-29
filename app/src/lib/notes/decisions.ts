import { isDay } from "@shared/todos/index.ts";
import { copy } from "@/content/index.ts";
import { sentence, str } from "./facts.ts";
import { folderRows, type FolderRow } from "./folders.ts";
import { areasOf } from "./goals.ts";
import { shownName } from "./locks.ts";
import { slugOf, type StoredNote } from "./model.ts";

export interface DecisionRow extends FolderRow {
  sub: string;
}

export interface Decisions {
  open: DecisionRow[];
  decided: DecisionRow[];
}

interface Dated {
  row: DecisionRow;
  day: string;
}

function dayIn(value: unknown): string {
  const day = str(value).slice(0, 10);
  return isDay(day) ? day : "";
}

function dayWords(day: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date(`${day}T12:00:00`));
}

function areaNames(note: StoredNote, notes: StoredNote[]): string {
  return areasOf(note)
    .map((slug) => {
      const area = notes.find((n) => n.path.startsWith("areas/") && slugOf(n.path) === slug);
      return area ? shownName(area).title : sentence(slug);
    })
    .join(", ");
}

function openWords(day: string): string {
  return day ? copy.todos.decideBy(dayWords(day)) : copy.common.noDate;
}

function decidedWords(day: string): string {
  return day ? `${copy.notes.decided} ${dayWords(day)}` : "";
}

function dated(row: FolderRow, note: StoredNote, notes: StoredNote[]): Dated {
  const isDecided = note.status === "decided";
  const day = dayIn(isDecided ? note.meta.decided : note.meta.decide_by);
  const words = isDecided ? decidedWords(day) : openWords(day);
  const sub = [areaNames(note, notes), words].filter(Boolean).join(" · ");
  return { row: { ...row, sub }, day };
}

function soonestFirst(a: Dated, b: Dated) {
  return (a.day || "9999").localeCompare(b.day || "9999");
}

function newestFirst(a: Dated, b: Dated) {
  return b.day.localeCompare(a.day);
}

export function decisionsIn(notes: StoredNote[]): Decisions {
  const open: Dated[] = [];
  const decided: Dated[] = [];
  for (const row of folderRows(notes, "decisions")) {
    const note = notes.find((n) => n.path === row.path)!;
    if (note.status === "dropped") continue;
    (note.status === "decided" ? decided : open).push(dated(row, note, notes));
  }
  return {
    open: open.sort(soonestFirst).map((one) => one.row),
    decided: decided.sort(newestFirst).map((one) => one.row),
  };
}
