import { TodoRow } from "./todo-row.tsx";
import { deleteAction, doNowAction } from "./todo-row-actions.tsx";
import { Checkbox } from "@/components/checkbox/checkbox.tsx";
import { outsideFrom } from "@/components/outside/outside-items.ts";
import { useOutsideLink } from "@/components/outside/use-outside-link.ts";
import { doNow, openTodo, tickTodo } from "@/lib/flows/todos/todo-flow.ts";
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
  goal?: string;
  goalAreas?: string[];
  waiting?: boolean;
  now?: string;
  current?: boolean;
  href?: string;
  onTick?: () => void;
  onOpen?: () => void;
}

export function TodoRefRow(props: TodoRefRowProps) {
  const { todo, showSubject = true, done, tickNow, goal, waiting, onTick, onOpen } = props;
  const now = props.now ?? todayIso();
  const title = plainText(todo.text);
  const tag = showSubject && todo.kind !== "event" ? todo.subject : undefined;
  const outside = useOutsideLink(todo.text);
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
        start={<Checkbox checked label={title} onCheckedChange={doneMenu} />}
        onOpen={doneMenu}
        onMenu={doneMenu}
      />
    );
  const tickAtOnce = tickNow || todo.every !== undefined;
  const typed = inlineParts(todo.text);
  const shown = todoTitle(todo.text);
  function tick() {
    if (onTick) return onTick();
    void (tickAtOnce ? tickTodo(todo, goal) : openTodo(todo, "done"));
  }
  return (
    <TodoRow
      title={shown}
      tag={tag}
      when={whenLabel({ ...todo, due: todo.due ?? typed.due, waiting }, now)}
      people={typed.names}
      priority={todo.priority}
      goal={goal}
      goalAreas={props.goalAreas}
      from={outsideFrom(outside.link, outside.job)}
      start={<Checkbox label={shown} onCheckedChange={tick} />}
      current={props.current}
      href={props.href}
      onOpen={onOpen ?? menu}
      onMenu={menu}
      actions={[
        doNowAction(() => void doNow(todo)),
        deleteAction(() => void openTodo(todo, "drop")),
      ]}
    />
  );
}
