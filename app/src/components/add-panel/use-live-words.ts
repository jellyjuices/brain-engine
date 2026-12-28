import { useEffect, useState, type RefObject } from "react";
import { liveText } from "@/lib/flows/add/voice-flow.ts";
import type { Recording } from "@/lib/platform/recorder.ts";

const PIECE_MS = 4000;
export const LIVE_MS = 4200;

export type LiveWord = { id: number; text: string };

export function useLiveWords(recording: RefObject<Recording | null>, hearing: boolean) {
  const [words, setWords] = useState<LiveWord[]>([]);

  useEffect(() => {
    if (!hearing) return;
    let open = true;
    let busy = false;
    let next = 0;
    const timers = new Set<ReturnType<typeof setTimeout>>();

    async function ask() {
      const taken = recording.current;
      if (busy || !taken) return;
      busy = true;
      const text = await liveText(taken);
      busy = false;
      if (!open || !text) return;
      const added = text.split(/\s+/).map((word) => ({ id: next++, text: word }));
      const ids = new Set(added.map((word) => word.id));
      setWords((list) => [...list, ...added]);
      const timer = setTimeout(() => {
        timers.delete(timer);
        setWords((list) => list.filter((word) => !ids.has(word.id)));
      }, LIVE_MS);
      timers.add(timer);
    }

    const every = setInterval(() => void ask(), PIECE_MS);
    return () => {
      open = false;
      clearInterval(every);
      timers.forEach(clearTimeout);
      setWords([]);
    };
  }, [recording, hearing]);

  return words;
}
