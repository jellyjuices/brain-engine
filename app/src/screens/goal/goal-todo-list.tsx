import type { GoalStep } from "@shared/todos/index.ts";
import { List } from "@/components/list/list.tsx";
import { TodoRefRow } from "@/components/todo-row/todo-ref-row.tsx";
import { useNotes } from "@/hooks/use-notes.ts";
import { titleAt } from "@/lib/notes/goals.ts";
import { makeTodo } from "@/lib/notes/todos.ts";

export function GoalTodoList({ steps }: { steps: GoalStep[] }) {
  const notes = useNotes();
  return (
    <List variant="plain">
      {steps.map((step) => (
        <TodoRefRow
          key={`${step.path}::${step.text}`}
          todo={makeTodo({ ...step, subject: titleAt(notes, step.path) })}
          done={step.done}
          tickNow
          showSubject={false}
        />
      ))}
    </List>
  );
}
