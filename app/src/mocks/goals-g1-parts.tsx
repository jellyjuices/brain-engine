import { PlusIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { List } from "@/components/list/list.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { useGoalsMock } from "./goals-context.ts";
import { isNew } from "./goals-page-parts.tsx";
import { GoalTodoRow } from "./goals-todo-row.tsx";
import type { Goal, GoalTodo } from "./goals-types.ts";
import { GOALS_WORDS as W } from "./goals-words.ts";
import styles from "./goals-page.module.css";

export function WhyLine({ goal }: { goal: Goal }) {
  const { ask } = useGoalsMock();
  if (isNew(goal)) return null;
  function onEdit() {
    ask({ kind: "text", field: "why", goalId: goal.id });
  }
  if (!goal.why)
    return (
      <div className={styles.add}>
        <Button variant="ghost" size="sm" icon={PlusIcon} onClick={onEdit}>
          {W.addWhy}
        </Button>
      </div>
    );
  return (
    <button type="button" className={styles.whyLine} onClick={onEdit}>
      {goal.why}
    </button>
  );
}

export function NextTodo({ goal, todo }: { goal: Goal; todo: GoalTodo }) {
  return (
    <section className={styles.lead} aria-label={W.doNext}>
      <SectionHeader title={W.doNext} />
      <List variant="plain">
        <GoalTodoRow key={todo.id} goal={goal} todo={todo} />
      </List>
    </section>
  );
}
