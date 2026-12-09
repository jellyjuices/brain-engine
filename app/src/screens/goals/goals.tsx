import { PlusIcon } from "@phosphor-icons/react";
import { Banner } from "@/components/banner/banner.tsx";
import { Button } from "@/components/button/button.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { ReorderList } from "@/components/reorder-list/reorder-list.tsx";
import { orderGoals } from "@/flows/goal-fields-flow.ts";
import { seeGoalIdeas } from "@/flows/goal-ideas-flow.ts";
import { useLoaded } from "@/hooks/use-loaded.ts";
import { go } from "@/lib/platform/router.ts";
import { fetchGoals } from "@/lib/sync/goals-api.ts";
import { GoalCard } from "./goal-card.tsx";
import { useGoalIdeas } from "./use-goal-ideas.ts";
import styles from "./goals.module.css";
import { copy } from "@/content/index.ts";

export function GoalsScreen() {
  const { loaded: goals, retry } = useLoaded(fetchGoals, "goals");
  const ideas = useGoalIdeas();
  return (
    <>
      <PageHeader
        title={copy.goals.title}
        action={
          <Button variant="secondary" icon={PlusIcon} onClick={() => go("/build/goal")}>
            {copy.goals.addGoal}
          </Button>
        }
      />
      <div className={styles.body}>
        {ideas.length > 0 && (
          <Banner
            message={copy.goals.ideas.banner(ideas.length)}
            actionLabel={copy.goals.ideas.see}
            onAction={() => void seeGoalIdeas(ideas)}
          />
        )}
        {goals.kind === "loading" && <EmptyState kind="loading" what={copy.goals.what} />}
        {goals.kind === "offline" && (
          <EmptyState
            kind="offline"
            title={copy.goals.offlineTitle}
            body={copy.goals.offlineBody}
          />
        )}
        {(goals.kind === "error" || goals.kind === "missing") && (
          <EmptyState kind="error" what={copy.goals.what} onRetry={retry} />
        )}
        {goals.kind === "ready" && goals.data.length === 0 && (
          <EmptyState title={copy.goals.noGoalsTitle} body={copy.goals.noGoalsBody} />
        )}
        {goals.kind === "ready" && (
          <ReorderList
            className={styles.cards}
            items={goals.data}
            keyOf={(goal) => goal.path}
            labelOf={(goal) => goal.title}
            onReorder={(paths) => void orderGoals(paths)}
          >
            {(goal) => <GoalCard goal={goal} />}
          </ReorderList>
        )}
      </div>
    </>
  );
}
