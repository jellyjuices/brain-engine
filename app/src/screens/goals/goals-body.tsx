import { ArchiveIcon } from "@phosphor-icons/react";
import type { GoalLists } from "@shared/todos/index.ts";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { copy } from "@/content/index.ts";
import { ActiveGoals } from "./active-goals.tsx";
import { NextTodos } from "./next-todos.tsx";
import { useGoalOrder } from "./use-goal-order.ts";

export function GoalsBody({ lists }: { lists: GoalLists }) {
  const { goals, order } = useGoalOrder(lists.goals);
  return (
    <>
      {goals.length === 0 && (
        <EmptyState title={copy.goals.noGoalsTitle} body={copy.goals.noGoalsBody} />
      )}
      <NextTodos goals={goals} />
      {goals.length > 0 && <ActiveGoals goals={goals} onReorder={order} />}
      {lists.stopped.length > 0 && (
        <List>
          <ListRow
            icon={ArchiveIcon}
            title={copy.goals.stopped}
            end={lists.stopped.length}
            chevron
            href="/goals/stopped"
          />
        </List>
      )}
    </>
  );
}
