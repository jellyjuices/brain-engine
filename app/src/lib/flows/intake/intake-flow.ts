import { saveFlow, saveOutcome, type SaveOutcome } from "@/lib/flows/save/save-flow.ts";
import { withCare } from "@/lib/flows/save/care-flow.ts";
import { lensLabel } from "@/lib/notes/lens-label.ts";
import { summarize } from "@/lib/platform/summarizer.ts";
import { queueIntakeSave, queueIntakeSkip } from "@/lib/sync/writes.ts";
import type { IntakeQuestion } from "@/lib/sync/intake.ts";
import { copy } from "@/content/index.ts";

export interface IntakeDraft {
  answer: string;
  line: string;
  summary: string | null;
}

export async function shortenAnswer(answer: string): Promise<IntakeDraft> {
  const summary = await summarize(answer, "tldr");
  return { answer, line: summary ?? answer.trim(), summary };
}

export function saveIntakeAnswer(
  q: IntakeQuestion,
  draft: IntakeDraft,
  onUndone?: () => Promise<void>,
): Promise<SaveOutcome> {
  const line = draft.line.trim();
  return saveOutcome(
    withCare(
      () =>
        queueIntakeSave({
          lens: q.lens,
          question: q.question,
          line,
          raw: draft.answer.trim(),
          by: draft.summary !== null && line === draft.summary ? "gemini-nano" : "owner",
        }),
      line,
      draft.answer,
    ),
    copy.toast.savedTo(lensLabel(q.lens)),
    false,
    onUndone,
  );
}

export function laterIntakeQuestion(question: string): Promise<boolean> {
  return saveFlow(() => queueIntakeSkip(question), copy.intake.skipped);
}
