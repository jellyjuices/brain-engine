import {
  quietSave,
  saveFlow,
  saveOutcome,
  type QuietSave,
  type SaveOutcome,
} from "@/lib/flows/save/save-flow.ts";
import { withCare } from "@/lib/flows/save/care-flow.ts";
import { lensLabel } from "@/lib/notes/lens-label.ts";
import { summarize } from "@/lib/platform/summarizer.ts";
import { queueIntakeSave, queueIntakeSkip, queueIntakeTrack } from "@/lib/sync/writes.ts";
import type { IntakeQuestion, IntakeTrack } from "@/lib/sync/intake.ts";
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

export async function draftAnswer(q: IntakeQuestion, answer: string): Promise<IntakeDraft> {
  return q.lens ? shortenAnswer(answer) : { answer, line: answer, summary: null };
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
          ...(q.lens && { lens: q.lens }),
          ...(q.stage && { stage: q.stage }),
          question: q.question,
          line,
          raw: draft.answer.trim(),
          by: draft.summary !== null && line === draft.summary ? "gemini-nano" : "owner",
        }),
      line,
      draft.answer,
    ),
    q.lens ? copy.toast.savedTo(lensLabel(q.lens)) : copy.sort.addedTo(copy.nav.inbox),
    false,
    onUndone,
  );
}

export function laterIntakeQuestion({ question, stage }: IntakeQuestion): Promise<boolean> {
  return saveFlow(() => queueIntakeSkip(question, stage), copy.intake.skipped);
}

export function startIntakeTrack(track: IntakeTrack): Promise<QuietSave> {
  return quietSave(() => queueIntakeTrack(track));
}
