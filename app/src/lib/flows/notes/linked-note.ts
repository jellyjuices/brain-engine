import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import type { LinkedNote } from "@/lib/notes/properties.ts";
import { getNote } from "@/lib/storage/store.ts";

export async function newlyLinked(
  was: LinkedNote | undefined,
  now: LinkedNote | undefined,
): Promise<StoredNote | undefined> {
  if (!now?.path || now.path === was?.path) return undefined;
  const note = await getNote(now.path);
  if (!note) toast(copy.notes.linkGone, { tone: "error" });
  return note;
}
