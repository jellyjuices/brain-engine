import { DotsThreeIcon } from "@phosphor-icons/react";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { IconButton } from "@/components/icon-button/icon-button.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { useGoal } from "@/hooks/use-goal.ts";
import { useRoute } from "@/hooks/use-route.ts";
import { whenWords } from "@/lib/notes/goal-page.ts";
import { GoalBody } from "./goal-body.tsx";
import { openGoalOptions } from "./open-goal-options.ts";
import { copy } from "@/content/index.ts";

export function GoalScreen() {
  const { rest } = useRoute();
  const { goal, retry } = useGoal(rest);
  const ready = goal.kind === "ready" ? goal.data : undefined;
  return (
    <>
      <PageHeader
        title={ready?.title}
        kicker={ready && whenWords(ready)}
        fallback="/goals"
        areas={ready?.areas}
        action={
          ready && (
            <IconButton
              icon={DotsThreeIcon}
              label={copy.goals.options.open(ready.title)}
              onClick={() => void openGoalOptions(ready)}
            />
          )
        }
      />
      {goal.kind === "loading" && <EmptyState kind="loading" what={copy.goals.whatOne} />}
      {goal.kind === "offline" && (
        <EmptyState
          kind="offline"
          title={copy.common.noServer}
          body={copy.goals.offlineBody}
          onRetry={retry}
        />
      )}
      {goal.kind === "error" && (
        <EmptyState kind="error" what={copy.goals.whatOne} onRetry={retry} />
      )}
      {goal.kind === "missing" && (
        <EmptyState title={copy.goals.missingTitle} body={copy.goals.missingBody} />
      )}
      {ready && <GoalBody key={ready.path} goal={ready} />}
    </>
  );
}
