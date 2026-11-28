import { TodoRow, type TodoRowSurface } from "./todo-row.tsx";
import { deleteAction, doNowAction } from "./todo-row-actions.tsx";
import { Checkbox } from "@/components/checkbox/checkbox.tsx";
import { doNow, openTodo, tickTodo } from "@/flows/todo-flow.ts";
import { todayIso } from "@/lib/notes/model.ts";
import { plainText } from "@/lib/notes/search.ts";
import { todoTitle } from "@/lib/notes/todo-title.ts";
import { inlineParts } from "@shared/line/index.ts";
import { whenLabel } from "@/lib/notes/when-label.ts";
import type { TodoRef } from "@/lib/sync/local-edit.ts";

export interface TodoRefRowProps {
  todo: TodoRef;
  showSubject?: boolean;
  done?: boolean;
  tickNow?: boolean;
  surface?: TodoRowSurface;
}

export function TodoRefRow({ todo, showSubject = true, done, tickNow, surface }: TodoRefRowProps) {
  const title = plainText(todo.text);
  const tag = showSubject && todo.kind !== "event" ? todo.subject : undefined;
  function doneMenu() {
    void openTodo(todo, "doneMenu");
  }
  function menu() {
    void openTodo(todo, "menu");
  }
  if (done)
    return (
      <TodoRow
        title={title}
        tag={tag}
        checked
        surface={surface}
        start={<Checkbox checked label={title} onCheckedChange={doneMenu} />}
        onOpen={doneMenu}
        onMenu={doneMenu}
      />
    );
  const tickAtOnce = tickNow || todo.every !== undefined;
  const typed = inlineParts(todo.text);
  const shown = todoTitle(todo.text);
  return (
    <TodoRow
      title={shown}
      tag={tag}
      surface={surface}
      when={whenLabel({ ...todo, due: todo.due ?? typed.due }, todayIso())}
      people={typed.names}
      start={
        <Checkbox
          label={shown}
          onCheckedChange={() => void (tickAtOnce ? tickTodo(todo) : openTodo(todo, "done"))}
        />
      }
      onOpen={menu}
      onMenu={menu}
      actions={[
        doNowAction(() => void doNow(todo)),
        deleteAction(() => void openTodo(todo, "drop")),
      ]}
    />
  );
}
