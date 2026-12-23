import type { GoalView } from "@shared/todos/index.ts";
import { withGoalEdits } from "@/lib/sync/goal-edits.ts";
import { fetchGoal } from "@/lib/sync/goals-api.ts";
import type { Loaded } from "@/lib/sync/loaded.ts";
import { useLoaded } from "./use-loaded.ts";
import { useOutboxItems } from "./use-outbox-items.ts";

export function useGoal(path: string): { goal: Loaded<GoalView>; retry: () => void } {
  const { loaded, retry } = useLoaded(() => fetchGoal(path), path);
  const waiting = useOutboxItems();
  if (loaded.kind !== "ready") return { goal: loaded, retry };
  return { goal: { kind: "ready", data: withGoalEdits(loaded.data, waiting) }, retry };
}
