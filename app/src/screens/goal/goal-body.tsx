import { List } from "@/components/list/list.tsx";
import { GoalProgress } from "@/components/goal-progress/goal-progress.tsx";
import { GoalStepRow } from "@/components/goal-step-row/goal-step-row.tsx";
import type { GoalStep, GoalView } from "@shared/todos/index.ts";
import { openSteps, titleAt } from "@/lib/notes/goals.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { AddTodoButton } from "./add-todo-button.tsx";
import { GoalLinks } from "./goal-links.tsx";
import { GoalSection } from "./goal-section.tsx";
import styles from "./goal.module.css";
import { copy } from "@/content/index.ts";

export interface GoalBodyProps {
  goal: GoalView;
  notes: StoredNote[] | null;
}

export function GoalBody({ goal, notes }: GoalBodyProps) {
  const steps = openSteps(goal);
  function rows(list: GoalStep[]) {
    return (
      <List variant="plain">
        {list.map((step) => (
          <GoalStepRow
            surface="primary"
            key={`${step.path}::${step.text}`}
            step={step}
            goal={goal.title}
            subject={titleAt(notes, step.path)}
            showSubject={step.path !== goal.path}
          />
        ))}
      </List>
    );
  }
  return (
    <div className={styles.body}>
      {goal.total > 0 && (
        <div className={styles.progress}>
          <GoalProgress goal={goal} />
        </div>
      )}
      {goal.next && <GoalSection title={copy.goals.nextStep}>{rows([goal.next])}</GoalSection>}
      {goal.description.trim() && (
        <GoalSection title={copy.goals.about}>
          <p className={styles.text}>{goal.description}</p>
        </GoalSection>
      )}
      {goal.why.trim() && (
        <GoalSection title={copy.goals.why}>
          <p className={styles.text}>{goal.why}</p>
        </GoalSection>
      )}
      {steps.length > 0 ? (
        <GoalSection title={copy.goals.todos} count={steps.length}>
          {rows(steps)}
          <AddTodoButton path={goal.path} />
        </GoalSection>
      ) : (
        <AddTodoButton path={goal.path} />
      )}
      {goal.targets.length > 0 && (
        <GoalSection title={copy.goals.targets} count={goal.targets.length}>
          {rows(goal.targets)}
        </GoalSection>
      )}
      <GoalLinks goal={goal} />
    </div>
  );
}
