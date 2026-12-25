import { useEffect, useRef, useState } from "react";

const WAIT_MS = 1600;

export function useWait() {
  const [waiting, setWaiting] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  function wait(onDone: () => void) {
    setWaiting(true);
    timer.current = window.setTimeout(() => {
      setWaiting(false);
      onDone();
    }, WAIT_MS);
  }

  return { waiting, wait };
}
