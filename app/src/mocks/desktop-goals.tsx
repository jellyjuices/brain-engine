import { ArchiveIcon, PlusIcon } from "@phosphor-icons/react";
import type { GoalLists } from "@shared/todos/index.ts";
import { Button } from "@/components/button/button.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { copy } from "@/content/index.ts";
import { addGoal } from "@/lib/flows/goals/add-goal-flow.ts";
import { useGoals } from "@/hooks/use-goals.ts";
import { useNotes } from "@/hooks/use-notes.ts";
import { useRoute } from "@/hooks/use-route.ts";
import { nextSteps } from "@/lib/notes/goal-next.ts";
import { back } from "@/lib/platform/router.ts";
import { ActiveGoals } from "@/screens/goals/active-goals.tsx";
import goals from "@/screens/goals/goals.module.css";
import { LoadedGoals } from "@/screens/goals/loaded-goals.tsx";
import { NextTodos } from "@/screens/goals/next-todos.tsx";
import { StoppedGoals } from "@/screens/goals/stopped-goals.tsx";
import { useGoalOrder } from "@/screens/goals/use-goal-order.ts";
import { useDesktopLayout } from "@/shell/split/desktop-layout.ts";
import { DesktopSplit } from "@/shell/split/desktop-split.tsx";
import { DesktopGoalItem } from "./desktop-goal-item.tsx";

const STOPPED = "stopped";
const NO_GOALS: GoalLists = { goals: [], stopped: [] };

function GoalRows({ lists, open }: { lists: GoalLists; open: string }) {
  const { split } = useDesktopLayout();
  const { goals: ordered, order } = useGoalOrder(lists.goals);
  return (
    <>
      {!ordered.length && (
        <EmptyState title={copy.goals.noGoalsTitle} body={copy.goals.noGoalsBody} />
      )}
      {!split && <NextTodos goals={ordered} />}
      {ordered.length > 0 && <ActiveGoals goals={ordered} openPath={open} onReorder={order} />}
      {lists.stopped.length > 0 && (
        <List>
          <ListRow
            icon={ArchiveIcon}
            title={copy.goals.stopped}
            end={lists.stopped.length}
            chevron
            current={open === STOPPED}
            href="/goals/stopped"
          />
        </List>
      )}
    </>
  );
}

function OpenGoal({ open, lists }: { open: string; lists: GoalLists }) {
  const { split } = useDesktopLayout();
  if (open === STOPPED) return <StoppedGoals />;
  if (open)
    return (
      <DesktopGoalItem key={open} path={open} onBack={split ? undefined : () => back("/goals")} />
    );
  return (
    <>
      <PageHeader title={copy.goals.nextForEach} />
      <NextTodos goals={lists.goals} ownPage />
    </>
  );
}

export function DesktopGoals() {
  const { rest: open } = useRoute();
  const notes = useNotes();
  const { goals: loaded } = useGoals();
  const lists = loaded.kind === "ready" ? loaded.data : NO_GOALS;
  const isEmpty = open === "" && !lists.goals.length;
  const hasItem = open !== "" || nextSteps(lists.goals, notes).length > 0;
  const areas = [...lists.goals, ...lists.stopped].find((goal) => goal.path === open)?.areas;
  const rows = <LoadedGoals>{(ready) => <GoalRows lists={ready} open={open} />}</LoadedGoals>;
  const list = (
    <>
      <PageHeader
        title={copy.goals.title}
        action={
          <Button variant="secondary" icon={PlusIcon} onClick={() => void addGoal()}>
            {copy.goals.addGoal}
          </Button>
        }
      />
      {!isEmpty && <div className={goals.page}>{rows}</div>}
    </>
  );
  return (
    <DesktopSplit
      title={copy.goals.title}
      list={list}
      empty={isEmpty && rows}
      item={hasItem ? <OpenGoal open={open} lists={lists} /> : undefined}
      itemKey={open}
      itemLabel={open ? copy.goals.kicker : copy.goals.nextForEach}
      picked={open !== ""}
      areas={areas}
    />
  );
}
