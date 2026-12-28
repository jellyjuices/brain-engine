export const DAY_GROUPS = ["overdue", "today", "waiting"] as const;
export type DayGroup = (typeof DAY_GROUPS)[number];

export function groupOf(due: string | undefined, outcome: string | undefined, now: string): DayGroup | undefined {
  if (due && due < now) return "overdue";
  if (due === now) return "today";
  if (outcome === "waiting") return "waiting";
  return undefined;
}
