import { useEffect, useRef } from "react";
import { useAnswer, type AnswerView } from "@/components/ask-answer/use-answer.ts";
import { useHelperState } from "@/hooks/use-helper-state.ts";
import { startAskAnswer } from "@/lib/sync/ask-api.ts";
import { readQuestion } from "@shared/ask/question.ts";
import type { AskedLines } from "./use-remote-search.ts";

const SETTLE_MS = 750;

export function useFindAnswer(q: string, asked: AskedLines | null) {
  const helper = useHelperState();
  const { view, run, retry, reset } = useAnswer();
  const startedFor = useRef("");
  const isQuestion = readQuestion(q).isQuestion;
  const ready = helper === "on" && isQuestion && asked?.q === q ? asked : null;

  useEffect(() => {
    return () => {
      startedFor.current = "";
      reset();
    };
  }, [q, reset]);

  useEffect(() => {
    if (!ready || startedFor.current === ready.q) return;
    const timer = setTimeout(() => {
      startedFor.current = ready.q;
      void run(() => startAskAnswer(ready.q, ready.lines));
    }, SETTLE_MS);
    return () => clearTimeout(timer);
  }, [ready, run]);

  const shown: AnswerView = ready && view.state === "idle" ? { state: "working" } : view;
  return {
    view: shown,
    retry: () => void retry(),
    isOff: isQuestion && helper !== null && helper !== "on",
  };
}
