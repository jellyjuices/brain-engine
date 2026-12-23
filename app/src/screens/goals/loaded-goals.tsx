import type { ReactNode } from "react";
import type { GoalLists } from "@shared/todos/index.ts";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { copy } from "@/content/index.ts";
import { useLoaded } from "@/hooks/use-loaded.ts";
import { fetchGoals } from "@/lib/sync/goals-api.ts";

export function LoadedGoals({ children }: { children: (lists: GoalLists) => ReactNode }) {
  const { loaded, retry } = useLoaded(fetchGoals, "goals");
  if (loaded.kind === "ready") return children(loaded.data);
  if (loaded.kind === "loading") return <EmptyState kind="loading" what={copy.goals.what} />;
  if (loaded.kind === "offline")
    return (
      <EmptyState kind="offline" title={copy.goals.offlineTitle} body={copy.goals.offlineBody} />
    );
  return <EmptyState kind="error" what={copy.goals.what} onRetry={retry} />;
}
