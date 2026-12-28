import type { GoalIdea } from "@shared/groups/index.ts";
import { oneFieldSheet } from "@/components/one-field-sheet/one-field-sheet.tsx";
import { copy } from "@/content/index.ts";
import { goalRequest } from "@/lib/notes/goal-draft.ts";
import { noteHref } from "@/lib/notes/model.ts";
import { go } from "@/lib/platform/router.ts";
import { hideGoalIdea, showGoalIdea } from "@/lib/sync/goal-ideas.ts";
import { queueGoal } from "@/lib/sync/goal-writes.ts";
import { madeNote } from "@/lib/sync/landed-paths.ts";
import type { OutboxItem } from "@/lib/sync/outbox.ts";
import { saveOutcome, type DoneToast } from "@/lib/flows/save/save-flow.ts";

async function openSavedGoal(item: OutboxItem): Promise<DoneToast | null> {
  const made = madeNote(item.id);
  if (!made) return null;
  go(noteHref(made.path));
  return made.created ? null : { message: copy.goals.haveGoal, undo: false };
}

export async function addGoal(idea?: GoalIdea): Promise<void> {
  const typed = await oneFieldSheet(copy.goals.addSheet, idea?.text);
  if (!typed) return;
  const request = goalRequest(typed, idea?.id);
  const outcome = await saveOutcome(
    () => queueGoal(request),
    openSavedGoal,
    false,
    async () => {
      if (idea) showGoalIdea(idea.id);
    },
  );
  if (outcome === "saved" && idea) hideGoalIdea(idea.id);
}
