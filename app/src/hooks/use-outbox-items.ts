import type { OutboxItem } from "@/lib/sync/outbox.ts";
import { useLiveState } from "./use-live-state.ts";

export function useOutboxItems(): OutboxItem[] {
  return useLiveState().waiting;
}

export function useRefusedItems(): OutboxItem[] {
  return useLiveState().refused;
}
