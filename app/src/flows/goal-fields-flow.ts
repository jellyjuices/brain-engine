import type { GoalView } from "@shared/todos/index.ts";
import {
  queueGoalFields,
  queueGoalOrder,
  queueTargets,
  type GoalFieldsPayload,
} from "@/lib/sync/goal-writes.ts";
import { saveFlow } from "./save-flow.ts";
import { copy } from "@/content/index.ts";

export function saveGoalField(patch: GoalFieldsPayload, field: string, goal: string) {
  return saveFlow(() => queueGoalFields(patch), copy.goals.fields.saved(field, goal));
}

export function renameGoal(goal: GoalView, title: string) {
  return saveGoalField(
    { path: goal.path, base: goal.hash ?? "", title },
    copy.goals.fields.name.toLowerCase(),
    title,
  );
}

export function orderGoals(paths: string[]) {
  return saveFlow(() => queueGoalOrder({ paths }), copy.goals.moved);
}

export function addTarget(goal: GoalView, text: string) {
  return saveFlow(
    () => queueTargets({ path: goal.path, texts: [text] }),
    copy.sort.addedTo(goal.title),
  );
}
