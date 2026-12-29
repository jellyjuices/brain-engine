import { noteEditHref, noteHref } from "@/lib/notes/model.ts";
import { back, go } from "@/lib/platform/router.ts";
import { getNote } from "@/lib/storage/store.ts";
import { editNoteSheet, editsInSheet } from "./edit-note-flow.ts";

const editOrigin = { fromNote: false };

export async function openEditor(path: string): Promise<void> {
  const note = await getNote(path);
  if (note && editsInSheet(note)) return editNoteSheet(note);
  editOrigin.fromNote = true;
  go(noteEditHref(path));
}

export function leaveEditor(path: string): void {
  if (editOrigin.fromNote) back();
  else go(noteHref(path));
}
