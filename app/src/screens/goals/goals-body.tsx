import { BoxArrowDownIcon } from "@/components/icons/phosphor/index.ts";
import type { GoalLists } from "@shared/todos/index.ts";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { copy } from "@/content/index.ts";
import { ActiveGoals } from "./active-goals.tsx";
import { NextTodos } from "./next-todos.tsx";
import { useGoalOrder } from "./use-goal-order.ts";

export interface GoalsBodyProps {
  lists: GoalLists;
  open: string;
  linked: boolean;
  showsNext: boolean;
}

export function GoalsBody({ lists, open, linked, showsNext }: GoalsBodyProps) {
  const { goals, order } = useGoalOrder(lists.goals);
  return (
    <>
      {goals.length === 0 && (
        <EmptyState title={copy.goals.noGoalsTitle} body={copy.goals.noGoalsBody} />
      )}
      {showsNext && <NextTodos goals={goals} />}
      {goals.length > 0 && (
        <ActiveGoals goals={goals} openPath={open} linked={linked} onReorder={order} />
      )}
      {lists.stopped.length > 0 && (
        <List>
          <ListRow
            icon={BoxArrowDownIcon}
            title={copy.goals.stopped}
            end={lists.stopped.length}
            chevron
            current={open === "stopped"}
            href="/goals/stopped"
          />
        </List>
      )}
    </>
  );
}
