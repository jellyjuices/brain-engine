import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { has } from "@/lib/sync/outbox.ts";
import { queuedText } from "@/lib/sync/queued-text.ts";

export async function showEditDone(
  itemId: string,
  title: string,
  onUndo: () => void,
): Promise<void> {
  const waiting = await has(itemId);
  toast(waiting ? queuedText() : copy.toast.savedTo(title), {
    ...(waiting && { tone: "offline" as const, ms: 5000 }),
    actions: [{ label: copy.common.undo, onClick: onUndo }],
  });
}
