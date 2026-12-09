import { useLiveState } from "./use-live-state.ts";

export function useOutboxCount(): number {
  return useLiveState().waiting.length;
}
