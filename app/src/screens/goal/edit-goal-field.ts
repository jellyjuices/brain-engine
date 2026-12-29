import type { GoalView } from "@shared/todos/index.ts";
import { saveGoalField } from "@/lib/flows/goals/goal-fields-flow.ts";
import { changesField, fieldLabel, type GoalField } from "@/lib/notes/goal-fields.ts";
import { goalFieldSheet } from "./goal-field-sheet.tsx";

export async function editGoalField(goal: GoalView, field: GoalField) {
  const text = await goalFieldSheet(goal, field);
  if (text === null || !changesField(goal, field, text)) return;
  await saveGoalField(goal, { [field]: text }, fieldLabel(field));
}
