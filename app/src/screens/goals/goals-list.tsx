import type { GoalIdea } from "@shared/groups/index.ts";
import { Banner } from "@/components/banner/banner.tsx";
import { copy } from "@/content/index.ts";
import { seeGoalIdeas } from "@/lib/flows/goals/goal-ideas-flow.ts";
import { useDesktopLayout } from "@/shell/split/desktop-layout.ts";
import { GoalsBody } from "./goals-body.tsx";
import { GoalsState, type GoalsStateProps } from "./loaded-goals.tsx";
import styles from "./goals.module.css";

export interface GoalsListProps extends Pick<GoalsStateProps, "goals" | "retry"> {
  ideas: GoalIdea[];
  open: string;
}

export function GoalsList({ ideas, open, goals, retry }: GoalsListProps) {
  const { split } = useDesktopLayout();
  return (
    <div className={styles.page}>
      {ideas.length > 0 && (
        <Banner
          message={copy.goals.ideas.banner(ideas.length)}
          actionLabel={copy.common.getDetails}
          onAction={() => void seeGoalIdeas(ideas)}
        />
      )}
      <GoalsState goals={goals} retry={retry}>
        {(ready) => <GoalsBody lists={ready} open={open} linked={split} showsNext={!split} />}
      </GoalsState>
    </div>
  );
}
