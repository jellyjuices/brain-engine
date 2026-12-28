import type { GoalView } from "@shared/todos/index.ts";
import { List } from "@/components/list/list.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { copy } from "@/content/index.ts";
import { addGoalTodo } from "@/lib/flows/goals/goal-link-flow.ts";
import { editTarget } from "@/lib/flows/goals/target-flow.ts";
import { isNewGoal, nextTodo, openTargets } from "@/lib/notes/goal-page.ts";
import { GoalAddButton } from "./goal-add-button.tsx";
import { GoalFirstRows } from "./goal-first-rows.tsx";
import { GoalSection } from "./goal-section.tsx";
import { GoalTodoList } from "./goal-todo-list.tsx";
import { TargetRow } from "./target-row.tsx";
import styles from "./goal.module.css";

export function GoalNow({ goal }: { goal: GoalView }) {
  const words = copy.goals;
  if (isNewGoal(goal)) return goal.state === "active" ? <GoalFirstRows goal={goal} /> : null;
  const next = nextTodo(goal);
  const rest = goal.toward.filter((step) => step !== next);
  const targets = openTargets(goal);
  const todosTitle = next ? words.moreTodos : words.todos;
  const addTarget = <GoalAddButton label={words.addTarget} onClick={() => void editTarget(goal)} />;
  return (
    <>
      {next && (
        <section className={styles.next} aria-label={words.nextTodo}>
          <SectionHeader title={words.nextTodo} />
          <GoalTodoList steps={[next]} />
        </section>
      )}
      {targets.length > 0 && (
        <GoalSection title={words.targets}>
          <List variant="plain">
            {targets.map((target, place) => (
              <TargetRow key={`${place} ${target.text}`} goal={goal} target={target} />
            ))}
          </List>
          {addTarget}
        </GoalSection>
      )}
      <section aria-label={todosTitle}>
        {rest.length > 0 && <SectionHeader title={todosTitle} />}
        {rest.length > 0 && <GoalTodoList steps={rest} />}
        <GoalAddButton label={words.todoSheet.title} onClick={() => void addGoalTodo(goal.path)} />
      </section>
      {targets.length === 0 && addTarget}
    </>
  );
}
