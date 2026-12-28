import { useCallback, useState } from "react";
import { flushSync } from "react-dom";

function moved(change: () => void) {
  if (!document.startViewTransition) return change();
  document.startViewTransition(() => flushSync(change)).ready.catch(() => {});
}

export function useAskChat() {
  const [asked, setAsked] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [working, setWorking] = useState<readonly number[]>([]);

  const setBusy = useCallback((turn: number, busy: boolean) => {
    setWorking((now) => {
      if (now.includes(turn) === busy) return now;
      return busy ? [...now, turn] : now.filter((x) => x !== turn);
    });
  }, []);

  function send() {
    const question = draft.trim();
    function add() {
      setAsked((now) => [...now, question]);
      setDraft("");
    }
    if (asked.length) add();
    else moved(add);
  }

  return { asked, draft, setDraft, send, setBusy, busy: working.length > 0 };
}
