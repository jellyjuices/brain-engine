import type { GoalTarget, GoalView } from "@shared/todos/index.ts";
import { rowWords } from "@shared/todos/index.ts";
import { targetSheet } from "@/components/target-sheet/target-sheet.tsx";
import { copy } from "@/content/index.ts";
import { openTargets } from "@/lib/notes/goal-page.ts";
import { plainText } from "@/lib/notes/search.ts";
import {
  draftOf,
  rebasedDraft,
  sameDraft,
  targetRequest,
  type TargetDraft,
} from "@/lib/notes/target-draft.ts";
import { queueCrossOff, queueTargets } from "@/lib/sync/goal-writes.ts";
import { fetchGoal } from "@/lib/sync/goals-api.ts";
import { remove } from "@/lib/sync/outbox.ts";
import { saveFlow, saveOutcome } from "@/lib/flows/save/save-flow.ts";

function firstWords(draft: TargetDraft): string {
  const { text, rows } = targetRequest("", draft);
  return plainText(rows[0] ? `${text} · ${rows[0].text}` : text);
}

async function sendTarget(goal: GoalView, draft: TargetDraft): Promise<boolean> {
  const queued: string[] = [];
  const outcome = await saveOutcome(
    async () => {
      const item = await queueTargets(targetRequest(goal.path, draft));
      queued.push(item.id);
      return item;
    },
    {
      message: draft.was === undefined ? copy.toast.added : copy.goals.edited,
      detail: firstWords(draft),
    },
  );
  if (outcome === "saved") return true;
  await Promise.all(queued.map(remove));
  return false;
}

function deleteTarget(goal: GoalView, was: string) {
  return saveFlow(() => queueTargets({ path: goal.path, was, remove: true }), {
    message: copy.common.deleted,
    detail: plainText(was),
    tone: "deleted",
  });
}

export async function editTarget(
  goal: GoalView,
  target?: GoalTarget,
  typed?: TargetDraft,
): Promise<void> {
  const saved = draftOf(target);
  const answer = await targetSheet(saved, typed);
  if (!answer) return;
  if (answer.kind === "delete") {
    if (target) await deleteTarget(goal, target.text);
    return;
  }
  const { draft } = answer;
  if (sameDraft(saved, draft) || (await sendTarget(goal, draft))) return;
  const latest = await fetchGoal(goal.path);
  const fresh = latest.kind === "ready" ? latest.data : goal;
  const now = target && openTargets(fresh).find((one) => one.text === target.text);
  await editTarget(fresh, now, rebasedDraft(draft, target, now));
}

export async function tickTarget(goal: GoalView, target: GoalTarget, row?: string): Promise<void> {
  const { text } = target;
  await saveFlow(
    () => queueCrossOff({ path: goal.path, text, ...(row !== undefined && { row }) }),
    {
      message: copy.common.done,
      detail: plainText(row === undefined ? text : rowWords(text, row)),
      areas: goal.areas.length ? goal.areas : ["general"],
    },
  );
}
