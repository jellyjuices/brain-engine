import { useMemo } from "react";
import type { GoalLists } from "@shared/todos/index.ts";
import { withGoalListEdits } from "@/lib/sync/goal-list-edits.ts";
import { fetchGoals } from "@/lib/sync/goals-api.ts";
import type { Loaded } from "@/lib/sync/loaded.ts";
import { useLoaded } from "./use-loaded.ts";
import { useOutboxItems } from "./use-outbox-items.ts";

export function useGoals(): { goals: Loaded<GoalLists>; retry: () => void } {
  const { loaded, retry } = useLoaded(fetchGoals, "goals");
  const waiting = useOutboxItems();
  const saved = loaded.kind === "ready" ? loaded.data : undefined;
  const lists = useMemo(() => saved && withGoalListEdits(saved, waiting), [saved, waiting]);
  return { goals: lists ? { kind: "ready", data: lists } : loaded, retry };
}
