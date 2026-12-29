import type { GoalView } from "@shared/todos/index.ts";
import { copy } from "@/content/index.ts";
import { editTarget } from "@/lib/flows/goals/target-flow.ts";
import { editTodo } from "@/lib/flows/todos/edit-todo-flow.ts";
import { openTargets } from "@/lib/notes/goal-page.ts";
import { titleAt } from "@/lib/notes/goals.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { todoSub } from "@/lib/notes/properties.ts";
import { plainText } from "@/lib/notes/search.ts";
import { openRows } from "@/lib/notes/target-draft.ts";
import { todoTitle } from "@/lib/notes/todo-title.ts";
import { makeTodo } from "@/lib/notes/todos.ts";
import { EditRows } from "./edit-rows.tsx";

export function GoalEditLists({ goal, notes }: { goal: GoalView; notes: StoredNote[] }) {
  const targets = openTargets(goal);
  const steps = goal.toward.filter((step) => !step.done);
  const todos = steps.map((step) => makeTodo({ ...step, subject: titleAt(notes, step.path) }));
  return (
    <>
      <EditRows
        title={copy.goals.targets}
        rows={targets.map((target) => ({
          title: plainText(target.text),
          sub: openRows(target)
            .map((row) => plainText(row.text))
            .join(" · "),
        }))}
        onEdit={(place) => void editTarget(goal, targets[place])}
      />
      <EditRows
        title={copy.goals.todos}
        rows={todos.map(({ text, due, priority }) => ({
          title: todoTitle(text),
          sub: todoSub({ when: due, priority }),
        }))}
        onEdit={(place) => void editTodo(todos[place]!)}
      />
    </>
  );
}
