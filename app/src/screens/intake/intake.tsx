import styles from "./intake.module.css";
import { useState } from "react";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { Panel } from "@/components/panel/panel.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { laterIntakeQuestion, saveIntakeAnswer, shortenAnswer } from "@/flows/intake-flow.ts";
import { useGuarded } from "@/hooks/use-guarded.ts";
import { useIntakeQuestions } from "@/hooks/use-intake-questions.ts";
import { copy } from "@/content/index.ts";
import { IntakeAnswer } from "./intake-answer.tsx";

export function IntakeScreen() {
  const { result, current, finish, retry } = useIntakeQuestions();
  const [answer, setAnswer] = useState("");
  const { doing, run } = useGuarded<"later" | "next">();

  function answerThen(key: "later" | "next", write: () => Promise<boolean>) {
    if (!current) return;
    void run(
      async () => {
        if (!(await write())) return;
        finish(current.question);
        setAnswer("");
      },
      { key },
    );
  }

  return (
    <>
      <PageHeader title={copy.nav.intake} fallback="/add" />
      {!result && <EmptyState kind="loading" what={copy.intake.what} />}
      {result?.kind === "offline" && (
        <EmptyState
          kind="offline"
          title={copy.intake.offlineTitle}
          body={copy.intake.offlineBody}
        />
      )}
      {result?.kind === "error" && (
        <EmptyState kind="error" what={copy.intake.what} onRetry={retry} />
      )}
      {result?.kind === "ready" && !current && (
        <EmptyState title={copy.intake.noneTitle} body={copy.intake.noneBody} />
      )}
      {current && (
        <>
          <Panel>
            <p className={styles.intakeQuestion}>{current.question}</p>
          </Panel>
          <IntakeAnswer
            answer={answer}
            doing={doing}
            onChange={setAnswer}
            onLater={() => answerThen("later", () => laterIntakeQuestion(current.question))}
            onNext={() =>
              answerThen("next", async () => saveIntakeAnswer(current, await shortenAnswer(answer)))
            }
          />
        </>
      )}
    </>
  );
}
