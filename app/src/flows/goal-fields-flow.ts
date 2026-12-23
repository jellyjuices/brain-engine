import type { GoalView } from "@shared/todos/index.ts";
import { queueGoalFields, queueGoalOrder, type GoalFieldsPayload } from "@/lib/sync/goal-writes.ts";
import { saveFlow } from "./save-flow.ts";
import { copy } from "@/content/index.ts";

export function saveGoalField(patch: GoalFieldsPayload, field: string, goal: string) {
  return saveFlow(() => queueGoalFields(patch), copy.goals.fields.saved(field, goal));
}

export function bringBackGoal(goal: GoalView) {
  return saveFlow(
    () => queueGoalFields({ path: goal.path, base: goal.hash ?? "", status: "active" }),
    copy.goals.isActive(goal.title),
  );
}

export function orderGoals(paths: string[], restore?: () => Promise<void>) {
  return saveFlow(() => queueGoalOrder({ paths }), copy.goals.moved, false, restore);
}
