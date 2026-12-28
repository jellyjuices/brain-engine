import { appendToSection, tidyText } from "@shared/line/index.ts";
import { winLine, WINS_HEADING } from "@shared/todos/index.ts";
import { GENERAL } from "@/lib/notes/wins.ts";
import { getNote, putNotes } from "@/lib/storage/store.ts";
import { api } from "./api.ts";
import { enqueue, registerHandler } from "./outbox.ts";

export interface WinPayload {
  text: string;
  date: string;
}

const kept = new Map<string, string>();

async function keepInCopy(itemId: string, { text, date }: WinPayload) {
  const general = await getNote(GENERAL);
  if (!general) return;
  const line = winLine(date, tidyText(text));
  await putNotes([{ ...general, body: appendToSection(general.body, WINS_HEADING, line) }]);
  kept.set(itemId, line);
}

export async function dropFromCopy(itemId: string) {
  const line = kept.get(itemId);
  const general = await getNote(GENERAL);
  if (!line || !general) return;
  const lines = general.body.split("\n");
  const at = lines.lastIndexOf(line);
  if (at < 0) return;
  lines.splice(at, 1);
  await putNotes([{ ...general, body: lines.join("\n") }]);
}

export function registerWinWrites() {
  registerHandler("win", async (item) => {
    const win = item.payload as WinPayload;
    const res = await api<{ created: boolean }>("/api/wins", {
      body: { ...win, client_id: item.id },
    });
    if (res.ok && res.data.created) await keepInCopy(item.id, win);
    return res;
  });
}

export function queueWin(text: string, date: string) {
  return enqueue<WinPayload>("win", { text, date });
}
