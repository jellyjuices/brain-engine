import { useState } from "react";
import type { GoalSummary } from "@shared/todos/index.ts";
import { Button } from "@/components/button/button.tsx";
import { List } from "@/components/list/list.tsx";
import { ReorderList } from "@/components/reorder-list/reorder-list.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { copy } from "@/content/index.ts";
import { shownTitle } from "@/lib/notes/locks.ts";
import { GoalListRow } from "./goal-list-row.tsx";
import styles from "./goals.module.css";

export interface ActiveGoalsProps {
  goals: GoalSummary[];
  openPath?: string;
  linked?: boolean;
  onReorder: (paths: string[]) => void;
}

export function ActiveGoals({ goals, openPath, linked, onReorder }: ActiveGoalsProps) {
  const [changing, setChanging] = useState(false);
  const canOrder = goals.length > 1;
  const ordering = changing && canOrder;
  return (
    <section aria-label={copy.goals.yourGoals}>
      <SectionHeader
        title={copy.goals.yourGoals}
        action={
          canOrder && (
            <Button variant="ghost" size="sm" onClick={() => setChanging(!ordering)}>
              {ordering ? copy.common.done : copy.goals.reorder}
            </Button>
          )
        }
      />
      {ordering ? (
        <ReorderList
          className={styles.ordering}
          items={goals}
          keyOf={(goal) => goal.path}
          labelOf={(goal) => shownTitle(goal.title)}
          onReorder={onReorder}
        >
          {(goal) => <GoalListRow goal={goal} ordering />}
        </ReorderList>
      ) : (
        <List variant="plain">
          {goals.map((goal) => (
            <GoalListRow
              key={goal.path}
              goal={goal}
              current={goal.path === openPath}
              linked={linked}
            />
          ))}
        </List>
      )}
    </section>
  );
}
