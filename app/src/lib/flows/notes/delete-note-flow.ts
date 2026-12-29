import { confirmSheet, type SheetAction } from "@/components/sheet/confirm-sheet.tsx";
import { noteMenuSheet } from "@/components/note-menu/note-menu-sheet.tsx";
import { copy } from "@/content/index.ts";
import { clearLeaving, markLeaving } from "@/lib/notes/leaving-note.ts";
import { linkCount } from "@/lib/notes/link-count.ts";
import { shownName } from "@/lib/notes/locks.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { allNotes, putNotes } from "@/lib/storage/store.ts";
import { queueNoteDelete } from "@/lib/sync/note-delete-write.ts";
import { saveFlow } from "@/lib/flows/save/save-flow.ts";

const DELETABLE_TYPES = ["Person", "Place", "Thing", "Journal"];

export function canDeleteNote(note: StoredNote): boolean {
  return DELETABLE_TYPES.includes(note.type ?? "");
}

export async function deleteNote(note: StoredNote, leaving = false): Promise<boolean> {
  const name = leaving ? note.title : shownName(note).title;
  const count = linkCount(await allNotes(), note.path);
  const choices: SheetAction[] = [
    { id: "cancel", label: copy.common.cancel, variant: "outlined" },
    { id: "delete", label: copy.common.delete, variant: "danger" },
    ...(count > 0
      ? [{ id: "links", label: copy.notes.deleteWithLinks(count), variant: "danger" as const }]
      : []),
  ];
  const choice = await confirmSheet(
    copy.notes.deleteTitle(name),
    copy.notes.deleteBody(count),
    choices,
  );
  if (choice !== "delete" && choice !== "links") return false;
  if (leaving) markLeaving(note.path);
  const saved = await saveFlow(
    async () => {
      await putNotes([], [note.path]);
      return queueNoteDelete(note.path, choice === "links");
    },
    { message: copy.notes.deleted(name), tone: "deleted" },
    true,
    async () => {
      clearLeaving(note.path);
      await putNotes([note]);
    },
  );
  if (!saved) clearLeaving(note.path);
  return saved;
}

export async function holdNote(note: StoredNote): Promise<void> {
  if (!canDeleteNote(note)) return;
  if ((await noteMenuSheet(shownName(note).title)) === "delete") await deleteNote(note);
}
