import { useState } from "react";
import type { GoalSummary } from "@shared/todos/index.ts";
import { useOpenItem } from "@/shell/split/use-open-item.ts";

export function goalsHref(path: string): string {
  return `/goals/${path.split("/").map(encodeURIComponent).join("/")}`;
}

function pathOf(goal: GoalSummary): string {
  return goal.path;
}

export function useOpenGoal(goals: GoalSummary[] | undefined, wanted: string): string {
  const near = useOpenItem(goals ?? [], pathOf, wanted || null, "goals");
  const [listed, setListed] = useState("");
  const isListed = !!goals?.some((goal) => goal.path === wanted);
  const kept = listed === wanted ? listed : "";
  const next = isListed ? wanted : kept;
  if (next !== listed) setListed(next);
  const hasLeft = !!goals && !isListed && kept !== "";
  return hasLeft ? (near?.path ?? "") : wanted;
}
