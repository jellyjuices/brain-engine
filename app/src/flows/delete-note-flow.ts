import { confirmSheet } from "@/components/sheet/confirm-sheet.tsx";
import { noteMenuSheet } from "@/components/note-menu/note-menu-sheet.tsx";
import { copy } from "@/content/index.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { putNotes } from "@/lib/storage/store.ts";
import { queueNoteDelete } from "@/lib/sync/note-delete-write.ts";
import { saveFlow } from "./save-flow.ts";

const DELETABLE_TYPES = ["Person", "Place", "Thing"];

export function canDeleteNote(note: StoredNote): boolean {
  return DELETABLE_TYPES.includes(note.type ?? "");
}

export async function deleteNote(note: StoredNote): Promise<boolean> {
  const choice = await confirmSheet(copy.notes.deleteTitle(note.title), copy.notes.deleteBody, [
    { id: "cancel", label: copy.common.cancel, variant: "outlined" },
    { id: "delete", label: copy.notes.delete, variant: "danger" },
  ]);
  if (choice !== "delete") return false;
  return saveFlow(
    async () => {
      await putNotes([], [note.path]);
      return queueNoteDelete(note.path);
    },
    { message: copy.notes.deleted(note.title), tone: "deleted" },
    true,
    () => putNotes([note]),
  );
}

export async function holdNote(note: StoredNote): Promise<void> {
  if (!canDeleteNote(note)) return;
  if ((await noteMenuSheet(note.title)) === "delete") await deleteNote(note);
}
