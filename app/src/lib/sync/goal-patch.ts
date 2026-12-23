import type { GoalView } from "@shared/todos/index.ts";

export interface GoalFields {
  title?: string;
  description?: string;
  why?: string;
  when?: string;
  status?: string;
  back?: string;
  areas?: string[];
  notes?: string;
}

type FieldName = keyof GoalFields;

export type SeenFields = Partial<Record<FieldName, string>>;

function seenField(goal: GoalView, name: FieldName): string {
  if (name === "areas") return [...goal.areas].sort().join(",");
  const value = name === "status" ? goal.state : goal[name];
  return (value ?? "").replace(/\s+/g, " ").trim();
}

export function goalPatch(goal: GoalView, fields: GoalFields) {
  const names = Object.keys(fields) as FieldName[];
  const was: SeenFields = Object.fromEntries(names.map((name) => [name, seenField(goal, name)]));
  return { path: goal.path, base: goal.hash ?? "", ...fields, was };
}

export function stillReads(goal: GoalView, was: SeenFields): boolean {
  return Object.entries(was).every(([name, words]) => seenField(goal, name as FieldName) === words);
}
