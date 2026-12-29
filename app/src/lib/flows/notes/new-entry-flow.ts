import { saveJournal } from "@/lib/flows/add/create-flow.ts";
import { todayIso } from "@/lib/notes/model.ts";
import type { LinkedNote } from "@/lib/notes/properties.ts";
import { readDraft, storeDraft } from "@/lib/storage/drafts.ts";

export const ENTRY_DRAFT = "write";

export interface NewEntry {
  title: string;
  date: string;
  about: LinkedNote | null;
  text: string;
}

export function blankEntry(): NewEntry {
  return { title: "", date: todayIso(), about: null, text: "" };
}

export async function keptEntry(): Promise<NewEntry> {
  const kept = await readDraft<NewEntry>(ENTRY_DRAFT);
  return kept?.text || kept?.title ? kept : blankEntry();
}

export async function saveEntry(entry: NewEntry): Promise<boolean> {
  const { title, text, date, about } = entry;
  const ok = await saveJournal({
    title: title.trim(),
    text: text.trim(),
    date,
    ...(about?.path && { about: about.path }),
  });
  if (!ok) await storeDraft(ENTRY_DRAFT, entry);
  return ok;
}
