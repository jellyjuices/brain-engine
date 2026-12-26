import type { ReactNode } from "react";
import type { GoalLists } from "@shared/todos/index.ts";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { copy } from "@/content/index.ts";
import { useGoals } from "@/hooks/use-goals.ts";

export function LoadedGoals({ children }: { children: (lists: GoalLists) => ReactNode }) {
  const { goals, retry } = useGoals();
  if (goals.kind === "ready") return children(goals.data);
  if (goals.kind === "loading") return <EmptyState kind="loading" what={copy.goals.what} />;
  if (goals.kind === "offline")
    return (
      <EmptyState
        kind="offline"
        title={copy.common.noServer}
        body={copy.goals.offlineBody}
        onRetry={retry}
      />
    );
  return <EmptyState kind="error" what={copy.goals.what} onRetry={retry} />;
}
