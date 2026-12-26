import { needsCare } from "@shared/care/index.ts";
import { showCare } from "@/lib/platform/care.ts";
import type { OutboxItem } from "@/lib/sync/outbox.ts";
import { saveFlow } from "./save-flow.ts";

export function withCare(write: () => Promise<OutboxItem>, ...said: (string | undefined)[]) {
  return async () => {
    const item = await write();
    if (needsCare(...said)) showCare();
    return item;
  };
}

export function saveWithCare(
  write: () => Promise<OutboxItem>,
  done: Parameters<typeof saveFlow>[1],
  ...said: (string | undefined)[]
): Promise<boolean> {
  return saveFlow(withCare(write, ...said), done);
}
