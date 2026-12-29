import { isDay, type GoalSummary } from "@shared/todos/index.ts";
import { ListRow } from "@/components/list/list-row.tsx";
import { copy } from "@/content/index.ts";
import { useNotes } from "@/hooks/use-notes.ts";
import { goalDay, stopWords } from "@/lib/notes/goal-page.ts";
import { isLockedAt, shownTitle } from "@/lib/notes/locks.ts";
import { noteHref } from "@/lib/notes/model.ts";
import { goalsHref } from "./goals-href.ts";

function dateWords(goal: GoalSummary): string | undefined {
  if (goal.state !== "active") return undefined;
  if (goal.backToday) return copy.goals.backToday;
  return isDay(goal.when) ? goalDay(goal.when) : goal.when;
}

export interface GoalListRowProps {
  goal: GoalSummary;
  ordering?: boolean;
  current?: boolean;
  linked?: boolean;
}

export function GoalListRow({ goal, ordering = false, current, linked }: GoalListRowProps) {
  const notes = useNotes();
  const href = linked ? goalsHref(goal.path) : noteHref(goal.path);
  return (
    <ListRow
      size="lg"
      current={current}
      shape="goal"
      areas={goal.areas.length ? goal.areas : ["general"]}
      title={shownTitle(goal.title)}
      locked={isLockedAt(notes ?? [], goal.path)}
      sub={stopWords(goal) ?? goal.description}
      end={ordering ? undefined : dateWords(goal)}
      href={ordering ? undefined : href}
    />
  );
}
