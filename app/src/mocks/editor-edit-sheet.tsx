import { editSheet } from "@/components/edit-sheet/edit-sheet.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { todoTitle } from "@/lib/notes/todo-title.ts";
import type { EditorSample, SheetDraft } from "./editor-data.ts";
import { sheetThing } from "./editor-sheet-form.tsx";

export async function editSample(
  sample: EditorSample,
  saved: SheetDraft,
  keep: (draft: SheetDraft) => void,
) {
  const next = await editSheet(sheetThing(sample), saved);
  if (!next) return;
  keep(next);
  toast(copy.toast.savedTo(todoTitle(next.title)), {
    action: { label: copy.common.undo, onClick: () => keep(saved) },
  });
}
