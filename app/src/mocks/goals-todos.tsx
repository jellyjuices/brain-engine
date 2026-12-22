import { PlusIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { Checkbox } from "@/components/checkbox/checkbox.tsx";
import { List } from "@/components/list/list.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { TodoRow } from "@/components/todo-row/todo-row.tsx";
import { useTodoChange } from "./goals-actions.tsx";
import { useGoalsMock } from "./goals-context.ts";
import type { Goal, GoalTodo } from "./goals-types.ts";
import { GOALS_WORDS as W } from "./goals-words.ts";
import styles from "./goals-page.module.css";

function todoWhen({ inToday, when }: GoalTodo) {
  if (inToday) return { label: W.inToday, status: "today" as const };
  return when ? { label: when, status: "due" as const } : undefined;
}

export interface GoalTodosProps {
  goal: Goal;
  title: string;
  todos: GoalTodo[];
}

export function GoalTodos({ goal, title, todos }: GoalTodosProps) {
  const { ask } = useGoalsMock();
  const patch = useTodoChange(goal.id);
  return (
    <section aria-label={title}>
      {todos.length > 0 && <SectionHeader title={title} />}
      <List variant="plain">
        {todos.map((todo) => (
          <TodoRow
            key={todo.id}
            title={todo.text}
            checked={todo.done}
            when={todoWhen(todo)}
            start={
              <Checkbox
                checked={todo.done ?? false}
                label={todo.text}
                onCheckedChange={(done) => patch(todo.id, { done })}
              />
            }
          />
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
