import { useEffect, useSyncExternalStore } from "react";
import { clearLeaving, isLeaving, subscribeLeaving } from "@/lib/notes/leaving-note.ts";

export function useLeaving(path: string): boolean {
  useEffect(() => () => clearLeaving(path), [path]);
  return useSyncExternalStore(subscribeLeaving, () => isLeaving(path));
}
