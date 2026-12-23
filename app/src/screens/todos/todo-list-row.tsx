import { DecisionRow } from "@/components/todo-row/decision-row.tsx";
import { TodoRefRow } from "@/components/todo-row/todo-ref-row.tsx";
import { noteHref } from "@/lib/notes/model.ts";
import { makeTodo } from "@/lib/notes/todos.ts";
import { goalOf, type ViewTodo } from "@/lib/notes/todo-views.ts";
import { go } from "@/lib/platform/router.ts";

export interface TodoListRowProps {
  todo: ViewTodo;
  now: string;
  showSubject: boolean;
}

export function TodoListRow({ todo, now, showSubject }: TodoListRowProps) {
  if (todo.kind === "decision")
    return <DecisionRow text={todo.text} path={todo.path} due={todo.due} now={now} />;
  const ref = makeTodo({
    text: todo.text,
    path: todo.path,
    subject: todo.noteTitle,
    ref: todo.ref,
    due: todo.due,
    every: todo.every,
    priority: todo.priority,
  });
  return (
    <TodoRefRow
      todo={ref}
      showSubject={showSubject}
      now={now}
      tickNow
      goal={goalOf(todo)}
      waiting={todo.outcome === "waiting"}
      onOpen={() => go(noteHref(todo.path))}
    />
  );
}
