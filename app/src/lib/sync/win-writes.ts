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

async function keepInCopy({ text, date }: WinPayload) {
  const general = await getNote(GENERAL);
  if (!general) return;
  const line = winLine(date, tidyText(text));
  await putNotes([{ ...general, body: appendToSection(general.body, WINS_HEADING, line) }]);
}

export function registerWinWrites() {
  registerHandler("win", async (item) => {
    const win = item.payload as WinPayload;
    const res = await api<{ created: boolean }>("/api/wins", {
      body: { ...win, client_id: item.id },
    });
    if (res.ok && res.data.created) await keepInCopy(win);
    return res;
  });
}

export function queueWin(text: string, date: string) {
  return enqueue<WinPayload>("win", { text, date });
}
