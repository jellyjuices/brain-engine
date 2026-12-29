import { useState } from "react";
import type { EmptyStateProps } from "@/components/empty-state/empty-state.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import {
  draftAnswer,
  laterIntakeQuestion,
  saveIntakeAnswer,
} from "@/lib/flows/intake/intake-flow.ts";
import { useGuarded } from "@/hooks/use-guarded.ts";
import { useIntakeQuestions } from "@/hooks/use-intake-questions.ts";
import { back } from "@/lib/platform/router.ts";
import { storeDraft } from "@/lib/storage/drafts.ts";
import type { IntakeQuestion as Asked, IntakeResult } from "@/lib/sync/intake.ts";
import { copy } from "@/content/index.ts";
import { IntakeClosing } from "./intake-closing.tsx";
import { IntakeCovered } from "./intake-covered.tsx";
import { IntakeEmpty } from "./intake-empty.tsx";
import { IntakeProgress } from "./intake-progress.tsx";
import { IntakeQuestion } from "./intake-question.tsx";
import { IntakeRoom } from "./intake-room.tsx";
import { useAnswerDraft } from "./use-answer-draft.ts";

function draftOf(question: string) {
  return `intake:${question}`;
}

function answerPath({ lens }: Asked) {
  return lens ? `me/${lens}.md` : "inbox/intake.md";
}

function emptyState(result: IntakeResult | null, onRetry: () => void): EmptyStateProps {
  if (!result) return { kind: "loading", what: copy.intake.what };
  if (result.kind === "error") return { kind: "error", what: copy.intake.what, onRetry };
  if (result.kind === "offline")
    return { kind: "offline", title: copy.common.noServer, body: copy.intake.offlineBody, onRetry };
  return { title: copy.intake.noneTitle, body: copy.intake.noneBody };
}

function close() {
  back("/add");
}

export function IntakeQueue() {
  const session = useIntakeQuestions();
  const { current, covered, progress, startsAt, turn, pass } = session;
  const draft = useAnswerDraft(current && draftOf(current.question));
  const [closing, setClosing] = useState(false);
  const [ending, setEnding] = useState(false);
  const { doing, run } = useGuarded<"skip" | "next">();
  const { answer } = draft;

  async function save(asked: Asked, text: string) {
    const outcome = await saveIntakeAnswer(asked, await draftAnswer(asked, text), async () => {
      await storeDraft(draftOf(asked.question), text);
      pass(asked.question, "waiting");
    });
    if (outcome !== "saved") return;
    draft.forget();
    pass(asked.question, "saved");
  }

  async function skip(asked: Asked, text: string) {
    if (text.trim()) {
      draft.leave();
      toast(copy.intake.skippedKept);
      pass(asked.question, "waiting");
    } else if (await laterIntakeQuestion(asked)) {
      draft.forget();
      pass(asked.question, "skipped");
    }
  }

  function done() {
    if (current) return setEnding(true);
    if (covered?.hasOther) session.startOther();
    else if (!session.moves) return close();
    setClosing(true);
  }

  if (closing)
    return (
      <IntakeRoom turn={turn}>
        <IntakeClosing
          saved={session.saved}
          wordsKept={!!answer?.trim() || session.hasWaiting}
          startsAt={
            startsAt && { phase: startsAt.phase.name, question: startsAt.question.question }
          }
          onKeepGoing={current && (() => setClosing(false))}
          onClose={close}
        />
      </IntakeRoom>
    );

  return (
    <IntakeRoom
      light={session.light}
      turn={turn}
      top={progress && <IntakeProgress {...progress} />}
      onDone={done}
    >
      {covered && <IntakeCovered {...covered} onStartOther={session.startOther} />}
      {!current && !covered && <IntakeEmpty {...emptyState(session.result, session.retry)} />}
      {current && answer !== null && (
        <IntakeQuestion
          key={current.question}
          question={current.question}
          from={answerPath(current)}
          typed={answer}
          doing={doing}
          busyLabel={current.lens && copy.intake.shortening}
          ending={ending}
          onEnded={() => {
            setEnding(false);
            setClosing(true);
          }}
          onType={draft.type}
          onSkip={() => void run(() => skip(current, answer), { key: "skip" })}
          onNext={() => void run(() => save(current, answer), { key: "next" })}
        />
      )}
    </IntakeRoom>
  );
}
