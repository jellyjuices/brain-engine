import { copy } from "@/content/index.ts";
import type { LockAfterId } from "@/lib/lock/lock-after.ts";
import { pastTime } from "@/lib/sync/update-view.ts";

export function lockText(after: LockAfterId): string {
  if (after === "never") return copy.settings.neverLocks;
  return copy.settings.locksAfter(copy.settings.lockAfterOptions[after]);
}

export function lastReachedText(lastSync?: string): string {
  if (!lastSync) return copy.settings.notReached;
  return copy.settings.lastReached(pastTime(lastSync, new Date().toISOString()));
}
