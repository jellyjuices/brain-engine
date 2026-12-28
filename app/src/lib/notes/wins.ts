import { historyIn } from "@shared/todos/index.ts";
import type { OutboxItem } from "@/lib/sync/outbox.ts";
import type { WinPayload } from "@/lib/sync/win-writes.ts";
import { isGoalPath, isLive, type StoredNote } from "./model.ts";

export const GENERAL = "areas/general.md";

export interface Win {
  text: string;
  date: string;
}

function holdsWins(note: StoredNote) {
  return isLive(note) && (note.path === GENERAL || isGoalPath(note.path));
}

function savedIn(note: StoredNote): Win[] {
  return historyIn(note.body, [])
    .reverse()
    .map(({ text, date }) => ({ text, date }));
}

function queuedIn(waiting: OutboxItem[]): Win[] {
  return waiting
    .filter((item) => item.kind === "win")
    .map((item) => item.payload as WinPayload)
    .reverse();
}

export function winsIn(notes: StoredNote[], waiting: OutboxItem[] = []): Win[] {
  const saved = notes.filter(holdsWins).flatMap(savedIn);
  return [...queuedIn(waiting), ...saved].sort((a, b) => b.date.localeCompare(a.date));
}
