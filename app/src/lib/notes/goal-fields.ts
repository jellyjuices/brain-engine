import type { GoalView } from "@shared/todos/index.ts";
import { copy } from "@/content/index.ts";

export type GoalField = "title" | "description" | "why" | "notes";

export function fieldLabel(field: GoalField): string {
  const labels: Record<GoalField, string> = {
    title: copy.goals.fields.name,
    description: copy.goals.about,
    why: copy.goals.why,
    notes: copy.notes.notes,
  };
  return labels[field];
}

export function fieldText(goal: GoalView, field: GoalField): string {
  return goal[field].trim();
}

export function changesField(goal: GoalView, field: GoalField, value: string): boolean {
  return value.trim() !== fieldText(goal, field);
}
