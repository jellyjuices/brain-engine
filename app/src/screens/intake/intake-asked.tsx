import styles from "./intake.module.css";
import { useEffect, useRef, useState } from "react";
import { parseOpenLine } from "@shared/line/index.ts";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { Panel } from "@/components/panel/panel.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { answerOpenQuestion } from "@/flows/open-question-flow.ts";
import { useDraft } from "@/hooks/use-draft.ts";
import { useGuarded } from "@/hooks/use-guarded.ts";
import { useNotes } from "@/hooks/use-notes.ts";
import { noteHref } from "@/lib/notes/model.ts";
import { back } from "@/lib/platform/router.ts";
import { readDraft, storeDraft } from "@/lib/storage/drafts.ts";
import { copy } from "@/content/index.ts";
import { IntakeAnswer } from "./intake-answer.tsx";

export function IntakeAsked({ path, line }: { path: string; line: string }) {
  const notes = useNotes();
  const [answer, setAnswer] = useState<string | null>(null);
  const typed = useRef<string | null>(null);
  const draftId = `intake:${path}\n${line}`;
  const draft = useDraft<string>(draftId, () => {
    if (typed.current !== null) void storeDraft(draftId, typed.current || null);
  });
  const { doing, run } = useGuarded<"next">();
  const note = notes?.find((n) => n.path === path);
  const question = parseOpenLine(line);
  const open = note?.body.split("\n").includes(line);
  const shown = note && question && (open || answer?.trim()) ? { note, question } : undefined;
  const loading = !notes || answer === null;

  useEffect(() => {
    void readDraft<string>(draftId).then((kept) => setAnswer(kept ?? ""));
  }, [draftId]);

  function type(text: string) {
    typed.current = text;
    setAnswer(text);
    draft.keep(text);
  }
  function forget() {
    typed.current = null;
    draft.drop();
  }
  function leave() {
    back(noteHref(path));
  }

  return (
    <>
      <PageHeader title={copy.nav.intake} onBack={leave} />
      {loading && <EmptyState kind="loading" what={copy.intake.what} />}
      {!loading && !shown && <EmptyState title={copy.intake.noneTitle} body={copy.line.noRoom} />}
      {!loading && shown && (
        <>
          <SectionHeader title={copy.line.openFrom(shown.note.title)} />
          <Panel>
            <p className={styles.intakeQuestion}>{shown.question.text}</p>
          </Panel>
          <IntakeAnswer
            answer={answer}
            doing={doing}
            nextBusyLabel={copy.intake.next}
            onChange={type}
            onLater={leave}
            onNext={() =>
              void run(() => answerOpenQuestion(path, line, answer, forget), { key: "next" })
            }
          />
        </>
      )}
    </>
  );
}
