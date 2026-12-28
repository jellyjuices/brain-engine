import type { GoalView } from "@shared/todos/index.ts";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { copy } from "@/content/index.ts";
import type { Loaded } from "@/lib/sync/loaded.ts";

export function GoalStates({ goal, retry }: { goal: Loaded<GoalView>; retry: () => void }) {
  if (goal.kind === "loading") return <EmptyState kind="loading" what={copy.goals.whatOne} />;
  if (goal.kind === "offline")
    return (
      <EmptyState
        kind="offline"
        title={copy.common.noServer}
        body={copy.goals.offlineBody}
        onRetry={retry}
      />
    );
  if (goal.kind === "error")
    return <EmptyState kind="error" what={copy.goals.whatOne} onRetry={retry} />;
  if (goal.kind === "missing")
    return <EmptyState title={copy.goals.missingTitle} body={copy.goals.missingBody} />;
  return null;
}
