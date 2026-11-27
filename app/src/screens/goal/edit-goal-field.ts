import type { GoalView } from "@shared/todos/index.ts";
import { saveGoalField } from "@/flows/goal-fields-flow.ts";
import { changesField, fieldLabel, type GoalField } from "@/lib/notes/goal-fields.ts";
import { goalFieldSheet } from "./goal-field-sheet.tsx";

export async function editGoalField(goal: GoalView, field: GoalField) {
  const text = await goalFieldSheet(goal, field);
  if (text === null || !changesField(goal, field, text)) return;
  const target = { path: goal.path, base: goal.hash ?? "", [field]: text };
  await saveGoalField(target, fieldLabel(field), goal.title);
}
