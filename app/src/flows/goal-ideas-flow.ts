import type { GoalIdea } from "@shared/groups/index.ts";
import { goalIdeasSheet } from "@/components/goal-ideas-sheet/goal-ideas-sheet.tsx";
import { ideaBuildPath } from "@/lib/notes/goal-ideas.ts";
import { go } from "@/lib/platform/router.ts";
import { hideGoalIdea, showGoalIdea } from "@/lib/sync/goal-ideas.ts";
import { flush } from "@/lib/sync/outbox.ts";
import { queueDeclineIdea } from "@/lib/sync/goal-writes.ts";
import { saveFlow } from "./save-flow.ts";
import { copy } from "@/content/index.ts";

async function declineGoalIdea(idea: GoalIdea): Promise<void> {
  hideGoalIdea(idea.id);
  const ok = await saveFlow(
    () => queueDeclineIdea({ id: idea.id }),
    { message: copy.goals.ideas.removed, tone: "deleted" },
    false,
    async () => {
      await flush();
      showGoalIdea(idea.id);
    },
  );
  if (!ok) showGoalIdea(idea.id);
}

export async function seeGoalIdeas(ideas: GoalIdea[]): Promise<void> {
  const picked = await goalIdeasSheet(ideas, declineGoalIdea);
  if (picked) go(ideaBuildPath(picked));
}
