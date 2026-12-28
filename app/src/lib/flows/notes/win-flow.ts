import { oneFieldSheet } from "@/components/one-field-sheet/one-field-sheet.tsx";
import { copy } from "@/content/index.ts";
import { todayIso } from "@/lib/notes/model.ts";
import { queueWin } from "@/lib/sync/win-writes.ts";
import { saveFlow } from "@/lib/flows/save/save-flow.ts";

export async function addWin(): Promise<void> {
  const text = await oneFieldSheet(copy.notes.wins.sheet);
  if (!text?.trim()) return;
  await saveFlow(() => queueWin(text.trim(), todayIso()), copy.notes.wins.added);
}
