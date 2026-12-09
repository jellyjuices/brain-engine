import { useSyncExternalStore } from "react";
import { liveState, onLiveChange, type LiveState } from "@/lib/sync/live-state.ts";

export function useLiveState(): LiveState {
  return useSyncExternalStore(onLiveChange, liveState);
}
