import { type Note, titleOf, today, typeOf } from "../core/notes.ts";
import type { Outcome } from "../../shared/line/index.ts";
import { personCalled } from "../../shared/sort/index.ts";
import { whenFrom } from "../../shared/todos/index.ts";

const NAMED_DAYS = ["today", "tomorrow"];

export function parseWhen(when: string, now = today()): { due?: string; outcome?: Outcome; label: string } {
  const word = when.trim().toLowerCase();
  const found = whenFrom(word, now);
  if (found?.kind === "someday") return { outcome: "someday", label: "someday" };
  if (found?.kind === "waiting") return { outcome: "waiting", label: "waiting on someone" };
  if (!found?.due) throw new Error(`Say when: today, tomorrow, a weekday, nov 20, YYYY-MM-DD, someday or waiting. Not "${when}".`);
  return { due: found.due, label: NAMED_DAYS.includes(word) ? word : found.due };
}

export function personNamed(notes: Note[], name: string): Note | undefined {
  return personCalled(notes.map((note) => ({ note, path: note.path, type: typeOf(note) ?? "", title: titleOf(note), aliases: [] })), name)?.note;
}

export function subjectTitled(notes: Note[], title: string): Note | undefined {
  const want = title.trim().toLowerCase();
  const hits = notes.filter((n) => !["Person", "Capture", "Lens", "Journal", "Area"].includes(typeOf(n) ?? "") && !n.path.startsWith(".") && titleOf(n).toLowerCase() === want);
  return hits.length === 1 ? hits[0] : undefined;
}
