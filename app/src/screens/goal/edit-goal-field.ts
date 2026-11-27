import type { GoalView } from "@shared/todos/index.ts";
import { saveGoalField } from "@/flows/goal-fields-flow.ts";
import { changesField, fieldLabel, type GoalField } from "@/lib/notes/goal-fields.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { goalFieldSheet } from "./goal-field-sheet.tsx";

export async function editGoalField(goal: GoalView, field: GoalField, notes: StoredNote[] | null) {
  const patch = await goalFieldSheet(goal, field, notes ?? []);
  const value = patch?.[field];
  if (!patch || value === undefined || !changesField(goal, field, value)) return;
  const target = { path: goal.path, base: goal.hash ?? "", ...patch };
  await saveGoalField(target, fieldLabel(field), goal.title);
}
