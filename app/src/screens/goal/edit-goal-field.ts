import type { GoalView } from "@shared/todos/index.ts";
import { oneFieldSheet } from "@/components/one-field-sheet/one-field-sheet.tsx";
import { copy } from "@/content/index.ts";
import { saveGoalField } from "@/lib/flows/goals/goal-fields-flow.ts";
import { changesField, fieldLabel, fieldText, type GoalField } from "@/lib/notes/goal-fields.ts";
import { pickWhy } from "./pick-goal-field.tsx";

function askField(goal: GoalView, field: GoalField): Promise<string | null> {
  if (field === "why") return pickWhy(fieldText(goal, field));
  const label = fieldLabel(field);
  const words = {
    title: copy.goals.fields.edit(label),
    context: goal.title,
    label,
    hideLabel: true,
    button: copy.common.save,
    multiline: field !== "title",
    optional: field !== "title",
  };
  return oneFieldSheet(words, fieldText(goal, field));
}

export async function editGoalField(goal: GoalView, field: GoalField) {
  const text = await askField(goal, field);
  if (text === null || !changesField(goal, field, text)) return;
  await saveGoalField(goal, { [field]: text }, fieldLabel(field));
}
