import { useState } from "react";
import { Button } from "@/components/button/button.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { GoalTodos } from "@/components/goal-todos/goal-todos.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { addTodosToGoal } from "@/flows/goal-link-flow.ts";
import { useGuarded } from "@/hooks/use-guarded.ts";
import { useNotesState } from "@/hooks/use-notes-state.ts";
import { useRoute } from "@/hooks/use-route.ts";
import { openTodoPicks, type TodoPick } from "@/lib/notes/goal-link.ts";
import { noteHref } from "@/lib/notes/model.ts";
import styles from "./goal-todos.module.css";
import { copy } from "@/content/index.ts";

export function GoalTodosScreen() {
  const { rest } = useRoute();
  const { notes, state } = useNotesState();
  const [items, setItems] = useState<TodoPick[]>([]);
  const { busy, run } = useGuarded();
  if (!notes)
    return (
      <>
        <PageHeader title={copy.goals.addTodosTitle} fallback="/goals" />
        <EmptyState kind="loading" what={copy.goals.what} />
      </>
    );
  const goal = notes.find((n) => n.path === rest && n.type === "Goal");

  function add() {
    if (goal) void run(() => addTodosToGoal(goal, items), { stayBusy: Boolean });
  }

  if (!goal)
    return (
      <>
        <PageHeader title={copy.goals.addTodosTitle} fallback="/goals" />
        {state === "offline" ? (
          <EmptyState kind="offline" />
        ) : (
          <EmptyState title={copy.goals.missingTitle} body={copy.goals.missingBody} />
        )}
      </>
    );
  return (
    <>
      <PageHeader
        title={copy.goals.addTodosTitle}
        kicker={goal.title}
        fallback={noteHref(goal.path)}
      />
      <div className={styles.body}>
        <p className={styles.hint}>{copy.goals.addTodosHint}</p>
        <GoalTodos choices={openTodoPicks(notes, goal.path)} items={items} onChange={setItems} />
        <Button size="lg" block busy={busy} disabled={items.length === 0} onClick={add}>
          {copy.goals.addTodosTo(items.length, goal.title)}
        </Button>
      </div>
    </>
  );
}
