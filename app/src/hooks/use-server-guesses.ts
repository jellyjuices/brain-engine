import { useEffect, useSyncExternalStore } from "react";
import {
  loadServerGuesses,
  onServerGuessesChange,
  serverGuesses,
} from "@/lib/sync/server-guesses.ts";
import { useSyncState } from "./use-sync-state.ts";

export function useServerGuesses(): ReadonlyMap<string, string> {
  const guesses = useSyncExternalStore(onServerGuessesChange, serverGuesses);
  const syncing = useSyncState().syncing;
  useEffect(() => {
    if (!syncing) void loadServerGuesses();
  }, [syncing]);
  return guesses;
}
