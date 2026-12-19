import { useEffect, useRef } from "react";
import { useAnswer } from "./use-answer.ts";
import { askAndStart } from "@/lib/sync/ask-api.ts";
import { AskAnswer } from "./ask-answer.tsx";
import styles from "./ask-turn.module.css";

export function AskTurn({
  question,
  onBusy,
}: {
  question: string;
  onBusy: (busy: boolean) => void;
}) {
  const { view, run, retry } = useAnswer();
  const started = useRef(false);

  useEffect(() => {
    if (!started.current) {
      started.current = true;
      void run(() => askAndStart(question));
    }
  }, [run, question]);

  useEffect(() => {
    onBusy(view.state === "idle" || view.state === "working");
  }, [view.state, onBusy]);

  return (
    <section className={styles.turn}>
      <p className={styles.asked}>{question}</p>
      <AskAnswer view={view} onRetry={() => void retry()} />
    </section>
  );
}
