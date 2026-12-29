import { useEffect, useSyncExternalStore } from "react";
import {
  closeNote,
  openedNote,
  openNote,
  showNote,
  subscribeOpened,
} from "@/lib/lock/open-note.ts";

function isHidden(): boolean {
  return document.visibilityState === "hidden";
}

export function useOpenNote(path: string, isFree: boolean): boolean {
  const opened = useSyncExternalStore(subscribeOpened, openedNote);

  useEffect(() => showNote(path), [path]);

  useEffect(() => {
    function follow() {
      if (isHidden()) closeNote(path);
      else if (isFree) openNote(path);
    }
    follow();
    document.addEventListener("visibilitychange", follow);
    return () => document.removeEventListener("visibilitychange", follow);
  }, [isFree, path]);

  return opened === path;
}
