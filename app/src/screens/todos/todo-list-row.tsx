import { DatedRow } from "@/components/todo-row/dated-row.tsx";
import { TodoRefRow } from "@/components/todo-row/todo-ref-row.tsx";
import { todoHref } from "@/lib/flows/todos/todo-address.ts";
import { kindLook } from "@/lib/notes/kinds.ts";
import { noteHref } from "@/lib/notes/model.ts";
import { goalOf, refOfTodo, type ViewTodo } from "@/lib/notes/todo-views.ts";
import { go } from "@/lib/platform/router.ts";

export interface TodoListRowProps {
  todo: ViewTodo;
  now: string;
  showSubject: boolean;
  current?: boolean;
  linked?: boolean;
  onOpen?: (todo: ViewTodo) => void;
}

export function TodoListRow(props: TodoListRowProps) {
  const { todo, now, showSubject, current, linked, onOpen } = props;
  const open = onOpen && (() => onOpen(todo));
  const href = linked ? todoHref(todo.ref) : undefined;
  if (todo.kind)
    return (
      <DatedRow
        text={todo.text}
        path={todo.path}
        due={todo.due}
        look={todo.kind === "event" ? kindLook("event") : undefined}
        now={now}
        current={current}
        href={href}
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
      href={href}
      onOpen={open ?? (() => go(noteHref(todo.path)))}
    />
  );
}
