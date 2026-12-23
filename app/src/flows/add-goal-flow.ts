import type { GoalIdea } from "@shared/groups/index.ts";
import { oneFieldSheet } from "@/components/one-field-sheet/one-field-sheet.tsx";
import { copy } from "@/content/index.ts";
import { goalRequest } from "@/lib/notes/goal-draft.ts";
import { noteHref } from "@/lib/notes/model.ts";
import { go } from "@/lib/platform/router.ts";
import { hideGoalIdea, showGoalIdea } from "@/lib/sync/goal-ideas.ts";
import { queueGoal } from "@/lib/sync/goal-writes.ts";
import { noteAfterSync } from "./build-flow.ts";
import { saveOutcome } from "./save-flow.ts";

async function openNewGoal(title: string): Promise<void> {
  const lower = title.toLowerCase();
  const made = await noteAfterSync((n) => n.type === "Goal" && n.title.toLowerCase() === lower);
  if (made) go(noteHref(made.path));
}

export async function addGoal(idea?: GoalIdea): Promise<void> {
  const typed = await oneFieldSheet(copy.goals.addSheet, idea?.text);
  if (!typed) return;
  const request = goalRequest(typed, idea?.id);
  let sent = false;
  const outcome = await saveOutcome(
    () => queueGoal(request),
    async () => {
      sent = true;
      return null;
    },
    false,
    async () => {
      if (idea) showGoalIdea(idea.id);
    },
  );
  if (outcome === "saved" && idea) hideGoalIdea(idea.id);
  if (sent) await openNewGoal(request.title);
}
