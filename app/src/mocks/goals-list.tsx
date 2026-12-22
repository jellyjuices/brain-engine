import { useState } from "react";
import { ArchiveIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { ReorderList } from "@/components/reorder-list/reorder-list.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { useGoalsMock } from "./goals-context.ts";
import { GoalRow } from "./goals-row.tsx";
import type { Goal } from "./goals-types.ts";
import { GOALS_WORDS as W } from "./goals-words.ts";
import styles from "./goals-page.module.css";

export interface GoalsListProps {
  title: string;
  goals: Goal[];
  onOrdering?: (ordering: boolean) => void;
}

export function GoalsList({ title, goals, onOrdering }: GoalsListProps) {
  const { active, open, order } = useGoalsMock();
  const [ordering, setOrdering] = useState(false);

  function toggle() {
    setOrdering(!ordering);
    onOrdering?.(!ordering);
  }

  return (
    <section aria-label={title}>
      <SectionHeader
        title={ordering ? W.yourGoals : title}
        action={
          active.length > 1 && (
            <Button variant="ghost" size="sm" onClick={toggle}>
              {ordering ? W.done : W.order}
            </Button>
          )
        }
      />
      {ordering ? (
        <ReorderList
          className={styles.ordering}
          items={active}
          keyOf={(goal) => goal.id}
          labelOf={(goal) => goal.title}
          onReorder={order}
        >
          {(goal) => <GoalRow goal={goal} />}
        </ReorderList>
      ) : (
        <List variant="plain" label={title}>
          {goals.map((goal) => (
            <GoalRow key={goal.id} goal={goal} onOpen={() => open(goal.id)} />
          ))}
        </List>
      )}
    </section>
  );
}

export function StoppedLink() {
  const { goals, openStopped } = useGoalsMock();
  const count = goals.filter((goal) => goal.stop).length;
  if (count === 0) return null;
  return (
    <List>
      <ListRow icon={ArchiveIcon} title={W.stopped} end={count} chevron onClick={openStopped} />
    </List>
  );
}
