import { editSheet } from "@/components/edit-sheet/edit-sheet.tsx";
import type { EditThing } from "@/components/edit-sheet/use-edit-form.ts";
import type { EditDraft } from "@/lib/notes/edit-draft.ts";
import { DRAFT_MS, readDraft, storeDraft } from "@/lib/storage/drafts.ts";

export interface SheetEdit {
  start: EditDraft;
  next: EditDraft;
  base: string;
}

export async function askEdit(
  id: string,
  thing: EditThing,
  start: EditDraft,
  base: string,
): Promise<SheetEdit | null> {
  const key = `sheet/${id}`;
  const kept = await readDraft<SheetEdit>(key);
  const edit = kept ?? { start, next: start, base };
  let timer: number | undefined;

  function keep(next: EditDraft) {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => void storeDraft(key, { ...edit, next }), DRAFT_MS);
  }

  const next = await editSheet(thing, edit.start, edit.next, keep);
  window.clearTimeout(timer);
  await storeDraft(key, null);
  return next && { ...edit, next };
}
