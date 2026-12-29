import { requestAdd } from "@/components/add-panel/add-request.ts";
import { noteOptionsSheet } from "@/components/note-options-sheet/note-options-sheet.tsx";
import { copy } from "@/content/index.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { tagChange } from "@/lib/notes/tag-order.ts";
import { back } from "@/lib/platform/router.ts";
import { queueNoteTags } from "@/lib/sync/line-writes.ts";
import { noteTags } from "@shared/tags/index.ts";
import { deleteNote } from "./delete-note-flow.ts";
import { openEditor } from "./edit-flow.ts";
import { saveFlow } from "@/lib/flows/save/save-flow.ts";

export async function tagNoteTo(note: StoredNote, picked: string[]): Promise<boolean> {
  const had = noteTags(note.body, note.tags).map((t) => t.word);
  const { add, remove } = tagChange(had, picked);
  if (add.length === 0 && remove.length === 0) return true;
  return saveFlow(() => queueNoteTags(note.path, add, remove), copy.line.tagsSaved, true);
}

export async function openNoteOptions(note: StoredNote): Promise<void> {
  const result = await noteOptionsSheet(note);
  if (!result) return;
  if (result.kind === "edit") await openEditor(note.path);
  if (result.kind === "add") requestAdd({ into: note.path });
  if (result.kind === "tags") await tagNoteTo(note, result.picked);
  if (result.kind === "delete" && (await deleteNote(note, true))) back();
}
