import { useState } from "react";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { Panel } from "@/components/panel/panel.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { IntakeAnswer } from "@/screens/intake/intake-answer.tsx";
import styles from "@/screens/intake/intake.module.css";
import { WORDS } from "./open-questions-data.ts";

export interface Asked {
  question: string;
  openFrom?: string;
}

export function IntakeMock({
  queue,
  onBack,
  onAnswered,
}: {
  queue: Asked[];
  onBack?: () => void;
  onAnswered?: (q: Asked, answer: string) => void;
}) {
  const [at, setAt] = useState(0);
  const [answer, setAnswer] = useState("");
  const current = queue[at];
  function step(save: boolean) {
    if (current && save) onAnswered?.(current, answer);
    setAnswer("");
    setAt((i) => i + 1);
  }
  return (
    <div style={{ padding: "0 var(--layout-gutter)", minHeight: "100dvh" }}>
      <PageHeader title={WORDS.intake} {...(onBack && { onBack })} />
      {!current && (
        <EmptyState title="No more questions now" body="Come back when you want to add more." />
      )}
      {current && (
        <>
          {current.openFrom && (
            <SectionHeader title={WORDS.fromSubject(current.openFrom)} as="h3" />
          )}
          <Panel>
            <p className={styles.intakeQuestion}>{current.question}</p>
          </Panel>
          <IntakeAnswer
            answer={answer}
            doing={null}
            onChange={setAnswer}
            onLater={() => step(false)}
            onNext={() => step(true)}
          />
        </>
      )}
    </div>
  );
}
