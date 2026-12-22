import { Checkbox } from "@/components/checkbox/checkbox.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { deleteAction, doNowAction } from "@/components/todo-row/todo-row-actions.tsx";
import { TodoRow } from "@/components/todo-row/todo-row.tsx";
import { todoSheet, type SheetResult, type Step } from "@/components/todo-sheet/todo-sheet.tsx";
import { copy } from "@/content/index.ts";
import { makeTodo } from "@/lib/notes/todos.ts";
import { whenLabel } from "@/lib/notes/when-label.ts";
import { useGoalsMock } from "./goals-context.ts";
import { TODAY, TOMORROW } from "./goals-dates.ts";
import type { Goal, GoalTodo } from "./goals-types.ts";
import { GOALS_WORDS as W } from "./goals-words.ts";

function useTodoMoves(goal: Goal, todo: GoalTodo) {
  const { change } = useGoalsMock();

  function put(next: GoalTodo | undefined, words: string) {
    const before = goal.todos;
    change(goal.id, (old) => ({
      ...old,
      todos: old.todos.flatMap((item) => (item.id === todo.id ? (next ?? []) : item)),
    }));
    toast(words, {
      detail: todo.text,
      action: {
        label: W.undo,
        onClick: () => change(goal.id, (old) => ({ ...old, todos: before })),
      },
    });
  }

  function apply(result: SheetResult) {
    if (result.kind === "done" || result.kind === "doneThenAdd" || result.kind === "skip")
      return finish();
    if (result.kind === "drop") return put(undefined, W.deleted);
    if (result.kind === "reopen") return put({ ...todo, done: false }, W.changed);
    if (result.kind === "stopRepeat") return put({ ...todo, every: undefined }, W.changed);
    if (result.kind === "edit") return put({ ...todo, text: result.text }, W.changed);
    if (result.kind === "move") return put({ ...todo, due: result.when }, W.changed);
    if (result.kind !== "priority") return;
    const priority = result.level === "normal" ? undefined : result.level;
    put({ ...todo, priority }, W.changed);
  }

  function finish() {
    put(todo.every ? { ...todo, due: TOMORROW } : { ...todo, done: true }, W.done);
  }

  async function open(step: Step) {
    const source = { ...todo, path: goal.id, subject: goal.title, ref: todo.id };
    const result = await todoSheet(makeTodo(source), step, TODAY);
    if (result) apply(result);
  }

  return {
    finish,
    open: (step: Step) => void open(step),
    today: () => put({ ...todo, due: TODAY }, copy.todo.movedToToday),
  };
}

export interface GoalTodoRowProps {
  goal: Goal;
  todo: GoalTodo;
  showGoal?: boolean;
}

export function GoalTodoRow({ goal, todo, showGoal }: GoalTodoRowProps) {
  const { finish, open, today } = useTodoMoves(goal, todo);
  function menu() {
    open(todo.done ? "doneMenu" : "menu");
  }
  return (
    <TodoRow
      title={todo.text}
      goal={showGoal ? goal.title : undefined}
      goalAreas={goal.areas}
      when={todo.done ? undefined : whenLabel(todo, TODAY)}
      priority={todo.priority}
      checked={todo.done}
      start={
        <Checkbox
          checked={todo.done ?? false}
          label={todo.text}
          onCheckedChange={todo.done ? menu : finish}
        />
      }
      onOpen={menu}
      onMenu={menu}
      actions={todo.done ? undefined : [doNowAction(today), deleteAction(() => open("drop"))]}
    />
  );
}
