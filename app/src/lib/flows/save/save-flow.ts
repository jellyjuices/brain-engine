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

type Done = string | DoneToast | ((item: OutboxItem) => Promise<string | DoneToast | null>);

async function doneToast(done: Done, item: OutboxItem): Promise<DoneToast | null> {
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

async function send(write: () => Promise<OutboxItem>, full: boolean) {
  const item = await write();
  const { dropped, refusal } = await flushHolding(item.id);
  void syncNow({ full });
  if (dropped || refusal) toast(refusal ?? copy.toast.rejected, { tone: "error" });
  return { item, refused: dropped || !!refusal };
}

export type QuietSave =
  { state: "sent" | "kept"; item: OutboxItem } | { state: "failed"; item?: OutboxItem };

export async function quietSave(write: () => Promise<OutboxItem>): Promise<QuietSave> {
  try {
    const { item, refused } = await send(write, false);
    if (refused) return { state: "failed", item };
    return { state: (await has(item.id)) ? "kept" : "sent", item };
  } catch {
    toast(copy.toast.failed, { tone: "error" });
    return { state: "failed" };
  }
}

async function showDone(done: Done, item: OutboxItem, restore?: () => Promise<void>) {
  const made = await doneToast(done, item);
  if (!made) return;
  const { message, undo = true, ...opts } = made;
  toast(message, undo && hasUndoId(item.id) ? withUndo(opts, item.id, restore) : opts);
}

export type SaveOutcome = "saved" | "refused" | "failed";

export async function saveOutcome(
  write: () => Promise<OutboxItem>,
  done: Done,
  full = false,
  restore?: () => Promise<void>,
): Promise<SaveOutcome> {
  try {
    const { item, refused } = await send(write, full);
    if (refused) return "refused";
    if (await has(item.id))
      toast(queuedText(), withUndo({ tone: "offline", ms: 5000 }, item.id, restore));
    else await showDone(done, item, restore);
    return "saved";
  } catch {
    toast(copy.toast.failed, { tone: "error" });
    return "failed";
  }
}

export async function saveFlow(
  write: () => Promise<OutboxItem>,
  done: Done,
  full = false,
  restore?: () => Promise<void>,
): Promise<boolean> {
  return (await saveOutcome(write, done, full, restore)) !== "failed";
}
