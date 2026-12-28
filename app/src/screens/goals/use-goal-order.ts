import { useState } from "react";
import type { GoalSummary } from "@shared/todos/index.ts";
import { orderGoals } from "@/lib/flows/goals/goal-fields-flow.ts";
import { inOrder } from "@/lib/notes/goal-order.ts";

export function useGoalOrder(saved: GoalSummary[]) {
  const [picked, setPicked] = useState<{ paths: string[]; over: GoalSummary[] } | null>(null);
  const goals = picked?.over === saved ? inOrder(saved, picked.paths) : saved;

  function order(paths: string[]) {
    setPicked({ paths, over: saved });
    void orderGoals(paths, async () => setPicked(null));
  }

  return { goals, order };
}
