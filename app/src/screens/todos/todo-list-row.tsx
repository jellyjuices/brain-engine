import { DecisionRow } from "@/components/todo-row/decision-row.tsx";
import { TodoRefRow } from "@/components/todo-row/todo-ref-row.tsx";
import { noteHref } from "@/lib/notes/model.ts";
import { goalOf, refOfTodo, type ViewTodo } from "@/lib/notes/todo-views.ts";
import { go } from "@/lib/platform/router.ts";

export interface TodoListRowProps {
  todo: ViewTodo;
  now: string;
  showSubject: boolean;
  current?: boolean;
  onOpen?: (todo: ViewTodo) => void;
}

export function TodoListRow({ todo, now, showSubject, current, onOpen }: TodoListRowProps) {
  const open = onOpen && (() => onOpen(todo));
  if (todo.kind === "decision")
    return (
      <DecisionRow
        text={todo.text}
        path={todo.path}
        due={todo.due}
        now={now}
        current={current}
        onOpen={open}
      />
    );
  return (
    <TodoRefRow
      todo={refOfTodo(todo)}
      showSubject={showSubject}
      now={now}
      tickNow
      goal={goalOf(todo)}
      waiting={todo.outcome === "waiting"}
      current={current}
      onOpen={open ?? (() => go(noteHref(todo.path)))}
    />
  );
}
