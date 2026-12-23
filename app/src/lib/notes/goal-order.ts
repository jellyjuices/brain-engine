import type { GoalSummary } from "@shared/todos/index.ts";

export function inOrder(goals: GoalSummary[], paths: string[]): GoalSummary[] {
  if (!goals.every((goal) => paths.includes(goal.path))) return goals;
  return [...goals].sort((a, b) => paths.indexOf(a.path) - paths.indexOf(b.path));
}
