import { confirmSheet, type SheetAction } from "@/components/sheet/confirm-sheet.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { forcePayload, queueForcePush } from "@/lib/sync/force-writes.ts";
import { remove, type OutboxItem } from "@/lib/sync/outbox.ts";
import { retryRefused } from "@/lib/sync/outbox-refused.ts";
import { refusedLine } from "@/lib/sync/refused-text.ts";
import { saveFlow } from "./save-flow.ts";
import { copy } from "@/content/index.ts";

function choices(item: OutboxItem): SheetAction[] {
  return [
    { id: "delete", label: copy.common.delete, variant: "danger" },
    ...(forcePayload(item)
      ? [{ id: "force", label: copy.sync.keepYours, variant: "outlined" as const }]
      : []),
    { id: "retry", label: copy.common.tryAgain, variant: "primary" },
  ];
}

async function deleteItem(item: OutboxItem, line: string) {
  const sure = await confirmSheet(copy.sync.deleteTitle, copy.sync.deleteBody(line), [
    { id: "keep", label: copy.common.cancel, variant: "outlined" },
    { id: "delete", label: copy.common.delete, variant: "danger" },
  ]);
  if (sure !== "delete") return;
  await remove(item.id);
  toast(copy.common.deleted, { tone: "deleted" });
}

async function forcePush(item: OutboxItem, name: string) {
  const mine = forcePayload(item);
  if (!mine) return;
  await saveFlow(
    async () => {
      const next = await queueForcePush(mine.path, mine.body);
      await remove(item.id);
      return next;
    },
    copy.sync.keptYours(name),
    true,
  );
}

export async function openRefused(item: OutboxItem): Promise<void> {
  const { title, sub } = refusedLine(item);
  const line = sub ? `${title} (${sub})` : title;
  const body = forcePayload(item)
    ? `${copy.sync.itemBody(line)} ${copy.sync.keepYoursBody}`
    : copy.sync.itemBody(line);
  const choice = await confirmSheet(copy.sync.couldNotSyncTitle, body, choices(item));
  if (choice === "delete") await deleteItem(item, line);
  else if (choice === "force") await forcePush(item, title);
  else if (choice === "retry")
    await saveFlow(
      async () => {
        await retryRefused(item.id);
        return item;
      },
      copy.common.syncing,
      true,
    );
}
