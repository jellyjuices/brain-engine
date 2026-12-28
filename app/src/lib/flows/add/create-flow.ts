import { go } from "@/lib/platform/router.ts";
import { noteAfterSync } from "./build-flow.ts";
import { niceDate, noteHref, type StoredNote } from "@/lib/notes/model.ts";
import { isSubject } from "@/lib/notes/subject-card.ts";
import { toast } from "@/components/toast/toast-store.ts";
import { pickNote } from "@/components/picker-sheet/picker-sheet.tsx";
import { queueFile, queueJournal, queueNoteEntry } from "@/lib/sync/writes.ts";
import { queueVoiceAudio } from "@/lib/sync/voice.ts";
import type { JournalPayload } from "@/lib/sync/write-payloads.ts";
import { saveWithCare } from "@/lib/flows/save/care-flow.ts";
import { saveFlow } from "@/lib/flows/save/save-flow.ts";
import { copy } from "@/content/index.ts";

const MAX_FILE_BYTES = 60 * 1024;

export function resourceName(title: string, text: string): string {
  return title.trim() || text.trim().split(/\s+/).slice(0, 6).join(" ") || copy.add.resource;
}

export function fileTitle(name: string): string {
  return (
    name
      .replace(/\.[^.]+$/, "")
      .replace(/[-_]+/g, " ")
      .trim() || name
  );
}

export async function addResourceText(text: string, title: string): Promise<boolean> {
  if (!text.trim()) {
    toast(copy.toast.resourceEmpty, { tone: "error" });
    return false;
  }
  if (new Blob([text]).size > MAX_FILE_BYTES) {
    toast(copy.toast.resourceTooBig, { tone: "error" });
    return false;
  }
  const name = resourceName(title, text);
  const ok = await saveFlow(
    () => queueFile(name, text, ["split"]),
    copy.sort.resourceAddedTo(name),
  );
  if (!ok) return false;
  const made = await noteAfterSync((n) => n.path.startsWith("resources/") && n.title === name);
  go(made ? noteHref(made.path) : "/add", true);
  return true;
}

export function pickAbout(): Promise<StoredNote | null> {
  return pickNote(copy.add.aboutWho, (n) => n.type === "Person" || n.type === "Event");
}

export async function readTextFile(file: File): Promise<string | null> {
  if (file.size > MAX_FILE_BYTES) {
    toast(copy.toast.resourceTooBig, { tone: "error" });
    return null;
  }
  return file.text();
}

export async function saveJournal(p: JournalPayload, recording?: Blob): Promise<boolean> {
  return saveWithCare(
    async () => {
      const item = await queueJournal(p);
      if (recording) await queueVoiceAudio(item.id, recording);
      return item;
    },
    copy.toast.journalSaved(niceDate(p.date)),
    p.title,
    p.text,
  );
}

export function pickSubject(): Promise<StoredNote | null> {
  return pickNote(copy.add.noteTitle, isSubject);
}

export function saveNote(
  text: string,
  about: StoredNote,
  date: string,
  message?: string,
): Promise<boolean> {
  return saveFlow(
    () => queueNoteEntry({ path: about.path, text, date }),
    message ?? copy.sort.addedTo(about.title),
  );
}
