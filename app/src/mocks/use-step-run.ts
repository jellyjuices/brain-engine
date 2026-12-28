import { useEffect, useState } from "react";

const STEP_MS = 1300;

export function useStepRun(count: number, failsAt: number | null, start = 0) {
  const [at, setAt] = useState(start);
  const [running, setRunning] = useState(false);
  const [failed, setFailed] = useState(false);
  const [failing, setFailing] = useState(failsAt);

  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => {
      if (at === failing) {
        setFailed(true);
        setRunning(false);
        return;
      }
      setAt(at + 1);
      if (at + 1 === count) setRunning(false);
    }, STEP_MS);
    return () => window.clearTimeout(timer);
  }, [running, at, failing, count]);

  function retry(from = at) {
    setFailing(null);
    setFailed(false);
    setAt(from);
    setRunning(true);
  }

  return { at, failed, running, done: at === count, start: () => setRunning(true), retry };
}

export type StepRun = ReturnType<typeof useStepRun>;
