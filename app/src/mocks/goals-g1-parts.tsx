import { CheckIcon, PlusIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { WhenChip } from "@/components/when-chip/when-chip.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { useTodoChange } from "./goals-actions.tsx";
import { useGoalsMock } from "./goals-context.ts";
import { isNew } from "./goals-page-parts.tsx";
import type { Goal, GoalTodo } from "./goals-types.ts";
import { GOALS_WORDS as W } from "./goals-words.ts";
import styles from "./goals-page.module.css";

export function WhyLine({ goal }: { goal: Goal }) {
  const { ask } = useGoalsMock();
  if (isNew(goal)) return null;
  function onEdit() {
    ask({ kind: "text", field: "why", goalId: goal.id });
  }
  if (!goal.why)
    return (
      <div className={styles.add}>
        <Button variant="ghost" size="sm" icon={PlusIcon} onClick={onEdit}>
          {W.addWhy}
        </Button>
      </div>
    );
  return (
    <button type="button" className={styles.whyLine} onClick={onEdit}>
      {goal.why}
    </button>
  );
}

export function NextAction({ goal, todo }: { goal: Goal; todo: GoalTodo }) {
  const patch = useTodoChange(goal.id);
  return (
    <section className={styles.nextAction} aria-label={W.doNext}>
      <p className={styles.eyebrow}>{W.doNext}</p>
      <h2 className={styles.actionText}>{todo.text}</h2>
      {todo.when && <WhenChip label={todo.when} status="due" />}
      <div className={styles.actionButtons}>
        <Button
          variant="outlined"
          icon={CheckIcon}
          onClick={() => {
            patch(todo.id, { done: true });
            toast(W.done, {
              detail: todo.text,
              action: { label: W.undo, onClick: () => patch(todo.id, { done: false }) },
            });
          }}
        >
          {W.markDone}
        </Button>
        <Button
          variant={todo.inToday ? "secondary" : "primary"}
          icon={todo.inToday ? CheckIcon : PlusIcon}
          aria-pressed={todo.inToday ?? false}
          onClick={() => {
            patch(todo.id, { inToday: !todo.inToday });
            if (!todo.inToday) toast(W.addedToToday, { detail: todo.text });
          }}
        >
          {todo.inToday ? W.inToday : W.addToTodayShort}
        </Button>
      </div>
    </section>
  );
}
