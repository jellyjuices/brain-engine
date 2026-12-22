import { CheckIcon, PlusIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { AreaIndicator } from "@/components/area-indicator/area-indicator.tsx";
import { Button } from "@/components/button/button.tsx";
import { Icon } from "@/components/icon/icon.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { useGoalsMock } from "./goals-context.ts";
import type { Goal, GoalTodo } from "./goals-types.ts";
import { GOALS_WORDS as W } from "./goals-words.ts";
import styles from "./goals-page.module.css";

const FIRST_ACTIONS = 4;

export function firstTodo(goal: Goal) {
  return goal.todos.find((todo) => !todo.done);
}

export function useTodoChange(goalId: string) {
  const { change } = useGoalsMock();
  return function patch(id: string, next: Partial<GoalTodo>) {
    change(goalId, (goal) => ({
      ...goal,
      todos: goal.todos.map((todo) => (todo.id === id ? { ...todo, ...next } : todo)),
    }));
  };
}

function ActionRow({ goal, todo }: { goal: Goal; todo: GoalTodo }) {
  const patch = useTodoChange(goal.id);
  const say = todo.inToday ? W.takeFromToday : W.addToToday;
  return (
    <ListRow
      title={todo.text}
      sub={
        <span className={styles.from}>
          <AreaIndicator areas={goal.areas} /> {goal.title}
        </span>
      }
      label={say(todo.text)}
      end={
        todo.inToday ? (
          <span className={styles.inToday}>
            <Icon icon={CheckIcon} />
            {W.inToday}
          </span>
        ) : (
          <Icon icon={PlusIcon} />
        )
      }
      onClick={() => {
        patch(todo.id, { inToday: !todo.inToday });
        if (!todo.inToday) toast(W.addedToToday, { detail: todo.text });
      }}
    />
  );
}

export function ActionList({ all = false }: { all?: boolean }) {
  const { active } = useGoalsMock();
  const [more, setMore] = useState(all);
  const actions = active.flatMap((goal) => {
    const todo = firstTodo(goal);
    return todo ? [{ goal, todo }] : [];
  });
  const hidden = actions.length - FIRST_ACTIONS;
  const shown = more ? actions : actions.slice(0, FIRST_ACTIONS);
  return (
    <>
      <List variant={all ? "ghost" : "plain"}>
        {shown.map(({ goal, todo }) => (
          <ActionRow key={goal.id} goal={goal} todo={todo} />
        ))}
      </List>
      {!more && hidden > 0 && (
        <Button variant="ghost" onClick={() => setMore(true)}>
          {W.showMore(hidden)}
        </Button>
      )}
    </>
  );
}
