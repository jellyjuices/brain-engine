import { PencilSimpleIcon } from "@phosphor-icons/react";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { IconButton } from "@/components/icon-button/icon-button.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { openEditor } from "@/flows/edit-flow.ts";
import { useGoal } from "@/hooks/use-goal.ts";
import { useRoute } from "@/hooks/use-route.ts";
import { whenWords } from "@/lib/notes/goal-page.ts";
import { GoalBody } from "./goal-body.tsx";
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
              icon={PencilSimpleIcon}
              label={copy.goals.edit(ready.title)}
              onClick={() => openEditor(ready.path)}
            />
          )
        }
      />
      {goal.kind === "loading" && <EmptyState kind="loading" what={copy.goals.whatOne} />}
      {goal.kind === "offline" && (
        <EmptyState kind="offline" title={copy.goals.offlineTitle} body={copy.goals.offlineBody} />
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
