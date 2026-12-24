import { useEffect, useState } from "react";

const STEP_MS = 1100;

export interface MockRun {
  started: boolean;
  done: number;
  failed: boolean;
  finished: boolean;
  start: () => void;
}

export function useMockRun(total: number, failAt?: number): MockRun {
  const [started, setStarted] = useState(false);
  const [done, setDone] = useState(0);
  const [failed, setFailed] = useState(false);
  const [retried, setRetried] = useState(false);
  const finished = done === total;

  useEffect(() => {
    if (!started || failed || finished) return;
    const timer = setTimeout(() => {
      if (done === failAt && !retried) setFailed(true);
      else setDone(done + 1);
    }, STEP_MS);
    return () => clearTimeout(timer);
  }, [started, failed, finished, done, failAt, retried]);

  function start() {
    if (failed) setRetried(true);
    setFailed(false);
    setStarted(true);
  }

  return { started, done, failed, finished, start };
}
