import { PlusIcon } from "@phosphor-icons/react";
import type { GoalLists } from "@shared/todos/index.ts";
import { Banner } from "@/components/banner/banner.tsx";
import { Button } from "@/components/button/button.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { copy } from "@/content/index.ts";
import { addGoal } from "@/flows/add-goal-flow.ts";
import { seeGoalIdeas } from "@/flows/goal-ideas-flow.ts";
import { useGoals } from "@/hooks/use-goals.ts";
import { useKeptPath } from "@/hooks/use-kept-path.ts";
import { useNotes } from "@/hooks/use-notes.ts";
import { useRoute } from "@/hooks/use-route.ts";
import { nextSteps } from "@/lib/notes/goal-next.ts";
import { back } from "@/lib/platform/router.ts";
import { useDesktopLayout } from "@/shell/split/desktop-layout.ts";
import { DesktopSplit } from "@/shell/split/desktop-split.tsx";
import { GoalItem } from "./goal-item.tsx";
import { GoalsBody } from "./goals-body.tsx";
import { GoalsState } from "./loaded-goals.tsx";
import { NextTodos } from "./next-todos.tsx";
import { StoppedGoals } from "./stopped-goals.tsx";
import { useGoalIdeas } from "./use-goal-ideas.ts";
import styles from "./goals.module.css";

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
  const route = useRoute();
  const rest = route.name === "goals" ? route.rest : "";
  const { split } = useDesktopLayout();
  const notes = useNotes();
  const lists = loaded.goals.kind === "ready" ? loaded.goals.data : undefined;
  const open = useKeptPath(lists?.goals, rest, "goals");
  const isEmpty = split && rest === "" && lists?.goals.length === 0;
  const hasItem = open !== "" || nextSteps(lists?.goals ?? [], notes).length > 0;
  const areas = lists && [...lists.goals, ...lists.stopped].find((g) => g.path === open)?.areas;

  const body = (
    <div className={styles.page}>
      {ideas.length > 0 && (
        <Banner
          message={copy.goals.ideas.banner(ideas.length)}
          actionLabel={copy.common.getDetails}
          onAction={() => void seeGoalIdeas(ideas)}
        />
      )}
      <GoalsState {...loaded}>
        {(ready) => <GoalsBody lists={ready} open={open} linked={split} showsNext={!split} />}
      </GoalsState>
    </div>
  );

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
