import { requestAdd } from "@/components/add-panel/add-request.ts";
import { timelineSheet } from "@/components/timeline-sheet/timeline-sheet.tsx";
import { copy } from "@/content/index.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { getNote, putNotes } from "@/lib/storage/store.ts";
import type { ChangeLine } from "@/lib/sync/changes-api.ts";
import { queueEdit } from "@/lib/sync/edit-send.ts";
import { queueDeleteLine } from "@/lib/sync/line-writes.ts";
import { saveFlow } from "@/lib/flows/save/save-flow.ts";

function dated(date: string, text: string) {
  return `- ${date} · ${text}`;
}

function rawLineOf(note: StoredNote, line: ChangeLine): string | undefined {
  const prefix = dated(line.date, "");
  return note.body
    .split("\n")
    .find((l) => l.startsWith(prefix) && l.slice(prefix.length).trim() === line.text);
}

function withLine(body: string, raw: string, next: string | null): string {
  const lines = body.split("\n");
  const at = lines.indexOf(raw);
  if (next === null) lines.splice(at, 1);
  else lines[at] = next;
  return lines.join("\n");
}

async function change<T>(note: StoredNote, body: string, send: () => Promise<T>): Promise<T> {
  await putNotes([{ ...note, body }]);
  try {
    return await send();
  } catch (error) {
    await putNotes([note]);
    throw error;
  }
}

async function saveEdit(note: StoredNote, raw: string, line: ChangeLine, text: string) {
  const one = text.replace(/\r?\n/g, " ").trim();
  if (!one) return false;
  const body = withLine(note.body, raw, dated(line.date, one));
  return saveFlow(
    () => change(note, body, () => queueEdit(note.path, body, note.hash)),
    copy.ask.edited,
  );
}

function deleteLine(note: StoredNote, raw: string) {
  const body = withLine(note.body, raw, null);
  return saveFlow(
    () => change(note, body, () => queueDeleteLine(note.path, raw)),
    copy.common.deleted,
    true,
    () => putNotes([note]),
  );
}

export async function openTimelineLine(line: ChangeLine, subject: string): Promise<void> {
  const note = await getNote(line.path);
  const raw = note && rawLineOf(note, line);
  if (!note || !raw) return;
  const choice = await timelineSheet(line);
  if (choice === "edit")
    requestAdd({
      about: subject,
      text: line.text,
      save: (text) => saveEdit(note, raw, line, text),
    });
  if (choice === "delete") await deleteLine(note, raw);
}
