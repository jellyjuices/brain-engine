import { goalRequest, type GoalDraft } from "@/lib/notes/goal-draft.ts";
import { noteHref } from "@/lib/notes/model.ts";
import { go } from "@/lib/platform/router.ts";
import { queueGoal } from "@/lib/sync/goal-writes.ts";
import { hideGoalIdea } from "@/lib/sync/goal-ideas.ts";
import { isWaiting } from "@/lib/sync/outbox.ts";
import type { TodoPick } from "@/lib/notes/goal-link.ts";
import { noteAfterSync } from "./build-flow.ts";
import { linkTodos } from "./goal-link-flow.ts";
import { saveFlow } from "./save-flow.ts";
import { copy } from "@/content/index.ts";

export async function saveGoal(draft: GoalDraft, linked: TodoPick[] = []): Promise<boolean> {
  const request = goalRequest(draft);
  let id = "";
  let sent = false;
  const ok = await saveFlow(
    async () => {
      const item = await queueGoal(request);
      id = item.id;
      return item;
    },
    async () => {
      sent = true;
      return copy.sort.addedTo(copy.goals.title);
    },
  );
  if (!ok || (!sent && !(await isWaiting(id)))) return false;
  if (draft.idea) hideGoalIdea(draft.idea);
  if (!sent) {
    go("/goals", true);
    return true;
  }
  const lower = request.title.toLowerCase();
  const made = await noteAfterSync((n) => n.type === "Goal" && n.title.toLowerCase() === lower);
  if (made) await linkTodos(made, linked);
  go(made ? noteHref(made.path) : "/goals", true);
  return true;
}
