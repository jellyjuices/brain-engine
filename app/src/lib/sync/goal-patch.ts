import type { GoalView } from "@shared/todos/index.ts";

const FIELD_NAMES = [
  "title",
  "description",
  "why",
  "when",
  "status",
  "back",
  "areas",
  "notes",
] as const;

type FieldName = (typeof FIELD_NAMES)[number];

export type GoalFields = Partial<Record<Exclude<FieldName, "areas">, string>> & {
  areas?: string[];
};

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

export function readsSame(a: GoalView, b: GoalView, fields: GoalFields): boolean {
  return FIELD_NAMES.filter((name) => fields[name] !== undefined).every(
    (name) => seenField(a, name) === seenField(b, name),
  );
}

export function stillReads(goal: GoalView, was: SeenFields): boolean {
  return Object.entries(was).every(([name, words]) => seenField(goal, name as FieldName) === words);
}
