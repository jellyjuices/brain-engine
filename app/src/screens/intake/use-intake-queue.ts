import { useState } from "react";
import { toast } from "@/components/toast/toast-store.ts";
import {
  draftAnswer,
  laterIntakeQuestion,
  saveIntakeAnswer,
} from "@/lib/flows/intake/intake-flow.ts";
import { useGuarded } from "@/hooks/use-guarded.ts";
import { useIntakeQuestions, type IntakeStart, type Passed } from "@/hooks/use-intake-questions.ts";
import { storeDraft } from "@/lib/storage/drafts.ts";
import type { IntakeQuestion as Asked } from "@/lib/sync/intake.ts";
import { copy } from "@/content/index.ts";
import type { IntakeQuestionProps } from "./intake-question.tsx";
import { useAnswerDraft } from "./use-answer-draft.ts";

function draftOf(question: string) {
  return `intake:${question}`;
}

function answerPath({ lens }: Asked) {
  return lens ? `me/${lens}.md` : "inbox/intake.md";
}

export function useIntakeQueue(
  start?: IntakeStart,
  onPass?: (question: string, state: Passed) => void,
) {
  const session = useIntakeQuestions(start);
  const { current } = session;
  const draft = useAnswerDraft(current && draftOf(current.question));
  const [closing, setClosing] = useState(false);
  const [ending, setEnding] = useState(false);
  const { doing, run } = useGuarded<"skip" | "next">();
  const { answer } = draft;

  function pass({ question }: Asked, state: Passed) {
    session.pass(question, state);
    onPass?.(question, state);
  }

  async function save(asked: Asked, text: string) {
    const outcome = await saveIntakeAnswer(asked, await draftAnswer(asked, text), async () => {
      await storeDraft(draftOf(asked.question), text);
      pass(asked, "waiting");
    });
    if (outcome !== "saved") return;
    draft.forget();
    pass(asked, "saved");
  }

  async function skip(asked: Asked, text: string) {
    if (text.trim()) {
      draft.leave();
      toast(copy.intake.skippedKept);
      pass(asked, "waiting");
    } else if (await laterIntakeQuestion(asked)) {
      draft.forget();
      pass(asked, "skipped");
    }
  }

  function ask(asked: Asked, typed: string): IntakeQuestionProps {
    return {
      question: asked.question,
      from: answerPath(asked),
      typed,
      doing,
      busyLabel: asked.lens && copy.intake.shortening,
      ending,
      onEnded() {
        setEnding(false);
        setClosing(true);
      },
      onType: draft.type,
      onSkip: () => void run(() => skip(asked, typed), { key: "skip" }),
      onNext: () => void run(() => save(asked, typed), { key: "next" }),
    };
  }

  return {
    session,
    asking: current && answer !== null ? ask(current, answer) : undefined,
    wordsKept: !!answer?.trim() || session.hasWaiting,
    closing,
    setClosing,
    end: () => setEnding(true),
  };
}
