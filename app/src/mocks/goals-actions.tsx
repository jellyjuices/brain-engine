import { CheckIcon, PlusIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { Button } from "@/components/button/button.tsx";
import { Checkbox } from "@/components/checkbox/checkbox.tsx";
import { List } from "@/components/list/list.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { TodoRow } from "@/components/todo-row/todo-row.tsx";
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

export function useTodoMoves(goalId: string, todo: GoalTodo) {
  const patch = useTodoChange(goalId);
  return {
    finish: () => {
      patch(todo.id, { done: true });
      toast(W.done, {
        detail: todo.text,
        action: { label: W.undo, onClick: () => patch(todo.id, { done: false }) },
      });
    },
    toggleToday: () => {
      patch(todo.id, { inToday: !todo.inToday });
      if (!todo.inToday) toast(W.addedToToday, { detail: todo.text });
    },
  };
}

function ActionRow({ goal, todo }: { goal: Goal; todo: GoalTodo }) {
  const { finish, toggleToday } = useTodoMoves(goal.id, todo);
  const say = todo.inToday ? W.takeFromToday : W.addToToday;
  return (
    <div className={styles.action}>
      <TodoRow
        title={todo.text}
        goal={goal.title}
        goalAreas={goal.areas}
        start={<Checkbox checked={false} label={todo.text} onCheckedChange={finish} />}
      />
      <Button
        variant={todo.inToday ? "secondary" : "outlined"}
        size="sm"
        icon={todo.inToday ? CheckIcon : PlusIcon}
        aria-label={say(todo.text)}
        onClick={toggleToday}
      >
        {W.inToday}
      </Button>
    </div>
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
