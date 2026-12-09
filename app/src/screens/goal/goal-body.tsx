import { List } from "@/components/list/list.tsx";
import { GoalProgress } from "@/components/goal-progress/goal-progress.tsx";
import { SubgoalCard } from "@/components/subgoal-card/subgoal-card.tsx";
import { GoalStepRow } from "@/components/goal-step-row/goal-step-row.tsx";
import type { GoalStep, GoalView } from "@shared/todos/index.ts";
import { openSteps, titleAt } from "@/lib/notes/goals.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { ReorderList } from "@/components/reorder-list/reorder-list.tsx";
import { orderGoals } from "@/flows/goal-fields-flow.ts";
import { AddTargetField } from "./add-target-field.tsx";
import { AddTodoButton } from "./add-todo-button.tsx";
import { GoalFreeText } from "./goal-free-text.tsx";
import { GoalLinks } from "./goal-links.tsx";
import { GoalSection } from "./goal-section.tsx";
import { GoalWhen } from "./goal-when.tsx";
import styles from "./goal.module.css";
import { copy } from "@/content/index.ts";

export interface GoalBodyProps {
  goal: GoalView;
  notes: StoredNote[] | null;
}

export function GoalBody({ goal, notes }: GoalBodyProps) {
  const subPaths = new Set(goal.subgoals.map((sub) => sub.path));
  const steps = openSteps(goal).filter((step) => !subPaths.has(step.path));
  function rows(list: GoalStep[]) {
    return (
      <List variant="plain">
        {list.map((step) => (
          <GoalStepRow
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
      <GoalFreeText goal={goal} field="description" title={copy.goals.about} />
      <GoalWhen goal={goal} />
      <GoalFreeText goal={goal} field="why" title={copy.goals.why} />
      {goal.subgoals.length > 0 && (
        <GoalSection title={copy.goals.subgoals} count={goal.subgoals.length}>
          <ReorderList
            className={styles.subs}
            items={goal.subgoals}
            keyOf={(sub) => sub.path}
            labelOf={(sub) => sub.title}
            onReorder={(paths) => void orderGoals(paths)}
          >
            {(sub) => <SubgoalCard goal={sub} />}
          </ReorderList>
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
      {goal.targets.length > 0 ? (
        <GoalSection title={copy.goals.targets} count={goal.targets.length}>
          {rows(goal.targets)}
          <AddTargetField goal={goal} />
        </GoalSection>
      ) : (
        <AddTargetField goal={goal} />
      )}
      <GoalLinks goal={goal} />
    </div>
  );
}
