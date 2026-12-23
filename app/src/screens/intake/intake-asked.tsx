import styles from "./intake.module.css";
import { useState } from "react";
import { parseOpenLine } from "@shared/line/index.ts";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { Panel } from "@/components/panel/panel.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { answerOpenQuestion } from "@/flows/open-question-flow.ts";
import { useGuarded } from "@/hooks/use-guarded.ts";
import { useNotes } from "@/hooks/use-notes.ts";
import { noteHref } from "@/lib/notes/model.ts";
import { back } from "@/lib/platform/router.ts";
import { copy } from "@/content/index.ts";
import { IntakeAnswer } from "./intake-answer.tsx";

export function IntakeAsked({ path, line }: { path: string; line: string }) {
  const notes = useNotes();
  const [answer, setAnswer] = useState("");
  const { doing, run } = useGuarded<"next">();
  const note = notes?.find((n) => n.path === path);
  const question = parseOpenLine(line);
  function leave() {
    back(noteHref(path));
  }

  return (
    <>
      <PageHeader title={copy.nav.intake} onBack={leave} />
      {!notes && <EmptyState kind="loading" what={copy.intake.what} />}
      {notes && !(note && question) && (
        <EmptyState title={copy.intake.noneTitle} body={copy.line.noRoom} />
      )}
      {note && question && (
        <>
          <SectionHeader title={copy.line.openFrom(note.title)} />
          <Panel>
            <p className={styles.intakeQuestion}>{question.text}</p>
          </Panel>
          <IntakeAnswer
            answer={answer}
            doing={doing}
            nextBusyLabel={copy.intake.next}
            onChange={setAnswer}
            onLater={leave}
            onNext={() => void run(() => answerOpenQuestion(path, line, answer), { key: "next" })}
          />
        </>
      )}
    </>
  );
}
