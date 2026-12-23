import { PlusIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { List } from "@/components/list/list.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { useGoalsMock } from "./goals-context.ts";
import { GoalTodoRow } from "./goals-todo-row.tsx";
import type { Goal, GoalTodo } from "./goals-types.ts";
import { GOALS_WORDS as W } from "./goals-words.ts";
import styles from "./goals-page.module.css";

export interface GoalTodosProps {
  goal: Goal;
  title: string;
  todos: GoalTodo[];
}

export function GoalTodos({ goal, title, todos }: GoalTodosProps) {
  const { ask } = useGoalsMock();
  return (
    <section aria-label={title}>
      {todos.length > 0 && <SectionHeader title={title} />}
      <List variant="plain">
        {todos.map((todo) => (
          <GoalTodoRow key={todo.id} goal={goal} todo={todo} />
        ))}
      </List>
      <div className={styles.add}>
        <Button
          variant="ghost"
          size="sm"
          icon={PlusIcon}
          onClick={() => ask({ kind: "text", field: "todo", goalId: goal.id })}
        >
          {W.addTodo}
        </Button>
      </div>
    </section>
  );
}
