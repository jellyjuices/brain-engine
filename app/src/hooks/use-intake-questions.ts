import { useEffect, useState } from "react";
import { fetchIntakeQuestions, type IntakeResult } from "@/lib/sync/intake.ts";

type Passed = "saved" | "skipped" | "waiting";

export function useIntakeQuestions() {
  const [result, setResult] = useState<IntakeResult | null>(null);
  const [passed, setPassed] = useState<Record<string, Passed>>({});
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    void fetchIntakeQuestions().then((r) => live && setResult(r));
    return () => {
      live = false;
    };
  }, [attempt]);
  const questions = result?.kind === "ready" ? result.questions : [];
  const states = Object.values(passed);
  function pass(question: string, state: Passed) {
    setPassed((old) => ({ ...old, [question]: state }));
  }
  function retry() {
    setResult(null);
    setAttempt((n) => n + 1);
  }
  return {
    result,
    current: questions.find((q) => !passed[q.question]),
    startsAt: questions.find((q) => (passed[q.question] ?? "waiting") === "waiting")?.question,
    hasWaiting: states.includes("waiting"),
    saved: states.filter((state) => state === "saved").length,
    moves: states.length,
    total: questions.length,
    pass,
    retry,
  };
}
