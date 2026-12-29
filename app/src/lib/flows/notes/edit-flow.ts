import { noteEditHref } from "@/lib/notes/model.ts";
import { go } from "@/lib/platform/router.ts";
import { getNote } from "@/lib/storage/store.ts";
import { editNoteSheet, editsInSheet } from "./edit-note-flow.ts";

export const editOrigin = { fromNote: false };

export async function openEditor(path: string): Promise<void> {
  const note = await getNote(path);
  if (note && editsInSheet(note)) return editNoteSheet(note);
  editOrigin.fromNote = true;
  go(noteEditHref(path));
}
