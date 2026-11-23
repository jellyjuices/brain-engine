import { noteEditHref } from "@/lib/notes/model.ts";
import { go } from "@/lib/platform/router.ts";

export const editOrigin = { fromNote: false };

export function openEditor(path: string) {
  editOrigin.fromNote = true;
  go(noteEditHref(path));
}
