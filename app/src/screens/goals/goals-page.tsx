import { PlusIcon } from "@/components/icons/phosphor/index.ts";
import type { GoalLists } from "@shared/todos/index.ts";
import { Button } from "@/components/button/button.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { copy } from "@/content/index.ts";
import { addGoal } from "@/lib/flows/goals/add-goal-flow.ts";
import { useGoals } from "@/hooks/use-goals.ts";
import { back } from "@/lib/platform/router.ts";
import { useDesktopLayout } from "@/shell/split/desktop-layout.ts";
import { DesktopSplit } from "@/shell/split/desktop-split.tsx";
import { GoalItem } from "./goal-item.tsx";
import { GoalsList } from "./goals-list.tsx";
import { NextTodos } from "./next-todos.tsx";
import { StoppedGoals } from "./stopped-goals.tsx";
import { useGoalIdeas } from "./use-goal-ideas.ts";
import { useOpenGoal } from "./use-open-goal.ts";

const STOPPED = "stopped";

function OpenGoal({ open, lists }: { open: string; lists?: GoalLists }) {
  const { split } = useDesktopLayout();
  if (open === STOPPED) return <StoppedGoals />;
  if (open)
    return <GoalItem key={open} path={open} onBack={split ? undefined : () => back("/goals")} />;
  return (
    <>
      <PageHeader title={copy.goals.nextForEach} />
      <NextTodos goals={lists?.goals ?? []} ownPage />
    </>
  );
}

export function GoalsPage() {
  const loaded = useGoals();
  const ideas = useGoalIdeas();
  const { split } = useDesktopLayout();
  const lists = loaded.goals.kind === "ready" ? loaded.goals.data : undefined;
  const { rest, open, hasItem, areas } = useOpenGoal(lists);
  const isEmpty = split && rest === "" && lists?.goals.length === 0;
  const body = <GoalsList {...loaded} ideas={ideas} open={open} />;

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
      {!isEmpty && body}
    </>
  );

  return (
    <DesktopSplit
      title={copy.goals.title}
      list={list}
      empty={isEmpty && body}
      item={hasItem ? <OpenGoal open={open} lists={lists} /> : undefined}
      itemKey={open}
      itemLabel={open ? copy.goals.kicker : copy.goals.nextForEach}
      picked={rest !== ""}
      areas={areas}
    />
  );
}
