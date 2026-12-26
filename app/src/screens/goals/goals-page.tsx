import { PlusIcon } from "@phosphor-icons/react";
import { Banner } from "@/components/banner/banner.tsx";
import { Button } from "@/components/button/button.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { copy } from "@/content/index.ts";
import { addGoal } from "@/flows/add-goal-flow.ts";
import { seeGoalIdeas } from "@/flows/goal-ideas-flow.ts";
import { GoalsBody } from "./goals-body.tsx";
import { LoadedGoals } from "./loaded-goals.tsx";
import { useGoalIdeas } from "./use-goal-ideas.ts";
import styles from "./goals.module.css";

export function GoalsPage() {
  const ideas = useGoalIdeas();
  return (
    <>
      <PageHeader
        title={copy.goals.title}
        action={
          <Button variant="secondary" icon={PlusIcon} onClick={() => void addGoal()}>
            {copy.goals.addGoal}
          </Button>
        }
      />
      <div className={styles.page}>
        {ideas.length > 0 && (
          <Banner
            message={copy.goals.ideas.banner(ideas.length)}
            actionLabel={copy.common.getDetails}
            onAction={() => void seeGoalIdeas(ideas)}
          />
        )}
        <LoadedGoals>{(lists) => <GoalsBody lists={lists} />}</LoadedGoals>
      </div>
    </>
  );
}
