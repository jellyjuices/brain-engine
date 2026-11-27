import { queueGoalFields, type GoalFieldsPayload } from "@/lib/sync/goal-writes.ts";
import { saveFlow } from "./save-flow.ts";
import { copy } from "@/content/index.ts";

export function saveGoalField(patch: GoalFieldsPayload, field: string, goal: string) {
  return saveFlow(() => queueGoalFields(patch), copy.goals.fields.saved(field, goal));
}
