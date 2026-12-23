import type { GoalSummary } from "@shared/todos/index.ts";
import type { OutboxItem } from "@/lib/sync/outbox.ts";

export function waitingOrder(waiting: OutboxItem[]): string[] | undefined {
  const last = waiting.filter((item) => item.kind === "goal-order").at(-1);
  return (last?.payload as { paths: string[] } | undefined)?.paths;
}

export function inOrder(goals: GoalSummary[], paths: string[] = []): GoalSummary[] {
  if (!goals.every((goal) => paths.includes(goal.path))) return goals;
  return [...goals].sort((a, b) => paths.indexOf(a.path) - paths.indexOf(b.path));
}
