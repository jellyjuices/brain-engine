import { oneFieldSheet } from "@/components/one-field-sheet/one-field-sheet.tsx";
import { copy } from "@/content/index.ts";
import { todayIso } from "@/lib/notes/model.ts";
import { dropFromCopy, queueWin } from "@/lib/sync/win-writes.ts";
import { saveFlow } from "@/lib/flows/save/save-flow.ts";

export async function addWin(): Promise<void> {
  const text = await oneFieldSheet(copy.notes.wins.sheet);
  if (!text?.trim()) return;
  let id = "";
  async function write() {
    const item = await queueWin(text!.trim(), todayIso());
    id = item.id;
    return item;
  }
  await saveFlow(write, copy.notes.wins.added, false, () => dropFromCopy(id));
}
