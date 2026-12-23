import { useState } from "react";
import type { GoalSummary } from "@shared/todos/index.ts";
import { orderGoals } from "@/flows/goal-fields-flow.ts";
import { useOutboxItems } from "@/hooks/use-outbox-items.ts";
import { inOrder, waitingOrder } from "@/lib/notes/goal-order.ts";

export function useGoalOrder(saved: GoalSummary[]) {
  const waiting = waitingOrder(useOutboxItems());
  const [picked, setPicked] = useState<{ paths: string[]; over: GoalSummary[] } | null>(null);
  const goals = inOrder(saved, picked?.over === saved ? picked.paths : waiting);

  function order(paths: string[]) {
    setPicked({ paths, over: saved });
    void orderGoals(paths, async () => setPicked(null));
  }

  return { goals, order };
}
