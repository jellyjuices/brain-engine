import type { TodoView } from "@shared/todos/index.ts";
import { todoHref } from "@/lib/flows/todos/todo-address.ts";
import { groupView, type ViewTodo } from "@/lib/notes/todo-views.ts";
import { go } from "@/lib/platform/router.ts";
import { useDesktopLayout } from "@/shell/split/desktop-layout.ts";
import { useOpenItem } from "@/shell/split/use-open-item.ts";
import { useShellLayout } from "@/shell/use-shell-layout.ts";

function refOf(todo: ViewTodo): string {
  return todo.ref;
}

function pick(todo: ViewTodo): void {
  go(todoHref(todo.ref));
}

export function useOpenTodo(rows: ViewTodo[], view: TodoView, wanted: string | null, now: string) {
  const { split } = useDesktopLayout();
  const wide = useShellLayout() === "wide";
  const shown = groupView(view, rows, now).flatMap((group) => group.items);
  const open = useOpenItem(shown, refOf, wanted, view);
  const picked = wanted !== null && (split || open?.ref === wanted);
  const rowProps = split
    ? { openRef: open?.ref, linked: true }
    : { onOpen: wide ? pick : undefined };
  return { open, picked, isAlone: split && !open, rowProps };
}
