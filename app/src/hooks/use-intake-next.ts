import { useEffect, useState } from "react";
import { fetchIntakeNext, type IntakeResult } from "@/lib/sync/intake.ts";

export function useIntakeNext() {
  const [result, setResult] = useState<IntakeResult | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    void fetchIntakeNext().then((r) => live && setResult(r));
    return () => {
      live = false;
    };
  }, [attempt]);

  function retry() {
    setResult(null);
    setAttempt((n) => n + 1);
  }

  return { result, retry };
}
