import { toast, type ToastOptions } from "@/components/toast/toast-store.ts";
import { flush, has, type OutboxItem } from "@/lib/sync/outbox.ts";
import { queuedText } from "@/lib/sync/queued-text.ts";
import { holdRefusal, takeRefusal } from "@/lib/sync/refusal-words.ts";
import { syncNow } from "@/lib/sync/sync.ts";
import { hasUndoId } from "@/lib/sync/undo-ids.ts";
import { undoSaved } from "./undo-flow.ts";
import { copy } from "@/content/index.ts";

export interface DoneToast extends ToastOptions {
  message: string;
  undo?: boolean;
}

type Done = string | DoneToast | ((item: OutboxItem) => Promise<string | DoneToast>);

async function doneToast(done: Done, item: OutboxItem): Promise<DoneToast> {
  const made = typeof done === "function" ? await done(item) : done;
  return typeof made === "string" ? { message: made } : made;
}

function withUndo(opts: ToastOptions, itemId: string, restore?: () => Promise<void>) {
  const { action, actions = [], ...rest } = opts;
  const undo = {
    label: copy.common.undo,
    onClick: () =>
      void undoSaved(itemId).then((ok) => {
        if (ok) return restore?.();
      }),
  };
  return { ...rest, actions: [...actions, ...(action ? [action] : []), undo] };
}

async function flushHolding(itemId: string) {
  holdRefusal(itemId);
  try {
    const { dropped } = await flush();
    return { dropped: dropped.includes(itemId), refusal: takeRefusal(itemId) };
  } finally {
    takeRefusal(itemId);
  }
}

export async function saveFlow(
  write: () => Promise<OutboxItem>,
  done: Done,
  full = false,
  restore?: () => Promise<void>,
): Promise<boolean> {
  try {
    const item = await write();
    const { dropped, refusal } = await flushHolding(item.id);
    void syncNow({ full });
    if (dropped || refusal) toast(refusal ?? copy.toast.rejected, { tone: "error" });
    else if (await has(item.id))
      toast(queuedText(), withUndo({ tone: "offline", ms: 5000 }, item.id, restore));
    else {
      const { message, undo = true, ...opts } = await doneToast(done, item);
      toast(message, undo && hasUndoId(item.id) ? withUndo(opts, item.id, restore) : opts);
    }
    return true;
  } catch {
    toast(copy.toast.failed, { tone: "error" });
    return false;
  }
}
