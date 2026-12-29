import { useState } from "react";
import type { GoalSummary } from "@shared/todos/index.ts";
import { Button } from "@/components/button/button.tsx";
import { List } from "@/components/list/list.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { TodoRefRow } from "@/components/todo-row/todo-ref-row.tsx";
import { copy } from "@/content/index.ts";
import { useNotes } from "@/hooks/use-notes.ts";
import { nextSteps } from "@/lib/notes/goal-next.ts";
import { titleAt } from "@/lib/notes/goals.ts";
import { shownTitle } from "@/lib/notes/locks.ts";
import { makeTodo } from "@/lib/notes/todos.ts";
import styles from "./goals.module.css";

const FIRST = 4;

export interface NextTodosProps {
  goals: GoalSummary[];
  ownPage?: boolean;
}

export function NextTodos({ goals, ownPage = false }: NextTodosProps) {
  const notes = useNotes();
  const [all, setAll] = useState(ownPage);
  const steps = nextSteps(goals, notes);
  const more = steps.length - FIRST;
  if (steps.length === 0) return null;
  return (
    <section className={ownPage ? undefined : styles.next} aria-label={copy.goals.nextForEach}>
      {!ownPage && <SectionHeader title={copy.goals.nextForEach} />}
      <List variant="plain">
        {steps.slice(0, all ? undefined : FIRST).map(({ goal, step }) => (
          <TodoRefRow
            key={goal.path}
            todo={makeTodo({ ...step, subject: titleAt(notes, step.path) })}
            goal={shownTitle(goal.title)}
            goalAreas={goal.areas}
            tickNow
            showSubject={false}
          />
        ))}
      </List>
      {!all && more > 0 && (
        <Button variant="ghost" onClick={() => setAll(true)}>
          {copy.goals.showMore(more)}
        </Button>
      )}
    </section>
  );
}
