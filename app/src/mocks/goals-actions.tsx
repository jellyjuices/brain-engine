import { useState } from "react";
import { Button } from "@/components/button/button.tsx";
import { List } from "@/components/list/list.tsx";
import { useGoalsMock } from "./goals-context.ts";
import { GoalTodoRow } from "./goals-todo-row.tsx";
import type { Goal } from "./goals-types.ts";
import { GOALS_WORDS as W } from "./goals-words.ts";

const FIRST_ACTIONS = 4;

export function firstTodo(goal: Goal) {
  return goal.todos.find((todo) => !todo.done);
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
          <GoalTodoRow key={todo.id} goal={goal} todo={todo} showGoal />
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
