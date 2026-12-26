import { useState } from "react";
import type { TodoView } from "@shared/todos/index.ts";
import { useNotes } from "@/hooks/use-notes.ts";
import { useRoute } from "@/hooks/use-route.ts";
import { todayIso, type StoredNote } from "@/lib/notes/model.ts";
import { localView, TODO_VIEW_TABS } from "@/lib/notes/todo-views.ts";
import { go, HOME } from "@/lib/platform/router.ts";

const FIRST: TodoView = "today";

function viewWith(notes: StoredNote[], ref: string): TodoView | undefined {
  const now = todayIso();
  return TODO_VIEW_TABS.map(({ id }) => id).find((id) =>
    localView(notes, id, now).some((todo) => todo.ref === ref),
  );
}

export function useTodoPlace() {
  const wanted = useRoute().params.get("open");
  const notes = useNotes();
  const [chosen, setChosen] = useState<TodoView | null>(wanted === null ? FIRST : null);
  const found = chosen === null && notes && wanted !== null && viewWith(notes, wanted);
  if (found) setChosen(found);

  function show(next: TodoView) {
    if (next === chosen) return;
    setChosen(next);
    if (wanted !== null) go(HOME, true);
  }

  return { wanted, view: found || (chosen ?? FIRST), show };
}
