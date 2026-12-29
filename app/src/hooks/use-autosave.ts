import { useRef } from "react";
import { useDraft } from "./use-draft.ts";

export const SEND_MS = 3000;

interface AutosaveSteps {
  send: () => Promise<void>;
  finish: () => Promise<unknown>;
}

export function useAutosave<Draft>(id: string, { send, finish }: AutosaveSteps) {
  const timer = useRef<number | undefined>(undefined);
  const queue = useRef(Promise.resolve());

  function sendNext() {
    queue.current = queue.current.then(send);
    return queue.current;
  }

  async function leave() {
    window.clearTimeout(timer.current);
    await sendNext();
    await finish();
  }

  const saver = useDraft<Draft>(id, () => void leave());

  function keep(draft: Draft, onKept: () => void) {
    saver.keep(draft, onKept);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void sendNext(), SEND_MS);
  }

  return { keep, drop: saver.drop };
}
