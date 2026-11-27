import type { GoalView } from "@shared/todos/index.ts";
import { areaLabel } from "@/lib/design/area-mix.ts";
import { copy } from "@/content/index.ts";

export type GoalField = "title" | "description" | "why" | "when" | "status" | "areas";

export const GOAL_FIELDS: GoalField[] = ["title", "description", "why", "when", "status", "areas"];

const STATUS_WORDS: Record<string, string> = copy.goals.fields.statuses;

export function statusLabel(id: string): string {
  return STATUS_WORDS[id] ?? areaLabel(id);
}

export function fieldLabel(field: GoalField): string {
  const labels: Record<GoalField, string> = {
    title: copy.goals.fields.name,
    description: copy.goals.about,
    why: copy.goals.why,
    when: copy.goals.fields.when,
    status: copy.goals.fields.status,
    areas: copy.goals.fields.areas,
  };
  return labels[field];
}

export function fieldText(goal: GoalView, field: GoalField): string {
  if (field === "status") return statusLabel(goal.status);
  if (field === "areas") return goal.areas.map(areaLabel).join(", ");
  if (field === "title") return goal.title;
  return (goal[field] ?? "").trim();
}

export function fieldEmpty(field: GoalField): string | undefined {
  if (field === "status" || field === "areas") return undefined;
  return copy.goals.fields.addField(fieldLabel(field).toLowerCase());
}

export function changesField(goal: GoalView, field: GoalField, value: string | string[]): boolean {
  if (field === "status") return value !== goal.status;
  if (Array.isArray(value)) return [...value].sort().join() !== [...goal.areas].sort().join();
  return value.trim() !== fieldText(goal, field);
}
