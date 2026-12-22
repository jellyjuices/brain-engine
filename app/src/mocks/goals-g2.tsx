import { ClockIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { Button } from "@/components/button/button.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { List } from "@/components/list/list.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { ViewTabs } from "@/components/view-tabs/view-tabs.tsx";
import { firstTodo } from "./goals-actions.tsx";
import { useGoalsMock } from "./goals-context.ts";
import { GoalFeature, WhyHero } from "./goals-g2-parts.tsx";
import { LineRow } from "./goals-line-row.tsx";
import { LinksList } from "./goals-links-view.tsx";
import { GoalsList, StoppedLink } from "./goals-list.tsx";
import {
  AddGoalButton,
  FirstRows,
  GoalHistory,
  isNew,
  OptionsButton,
  SetMarkButton,
  StopNote,
} from "./goals-page-parts.tsx";
import { GoalTodos } from "./goals-todos.tsx";
import type { Goal, GoalPageView } from "./goals-types.ts";
import { GOALS_WORDS as W } from "./goals-words.ts";
import styles from "./goals-page.module.css";

const FEATURED = 3;

const VIEWS: { value: GoalPageView; label: string }[] = [
  { value: "now", label: W.now },
  { value: "linked", label: W.linked },
  { value: "history", label: W.history },
];

export function GoalsPageG2() {
  const { active, ask } = useGoalsMock();
  const [ordering, setOrdering] = useState(false);
  const rest = active.slice(FEATURED);
  return (
    <>
      <PageHeader title={W.title} action={<AddGoalButton />} />
      <div className={styles.page}>
        {active.length === 0 && <EmptyState title={W.noneTitle} body={W.noneBody} />}
        {!ordering && active.length > 0 && (
          <div className={styles.features}>
            {active.slice(0, FEATURED).map((goal, i) => (
              <GoalFeature key={goal.id} goal={goal} place={i} />
            ))}
          </div>
        )}
        {!ordering && active.some((goal) => firstTodo(goal)) && (
          <Button
            variant="outlined"
            block
            icon={ClockIcon}
            onClick={() => ask({ kind: "actions" })}
          >
            {W.freeTime}
          </Button>
        )}
        {rest.length > 0 && <GoalsList title={W.moreGoals} goals={rest} onOrdering={setOrdering} />}
        <StoppedLink />
      </div>
    </>
  );
}

function NowView({ goal }: { goal: Goal }) {
  if (isNew(goal)) return <FirstRows goal={goal} />;
  return (
    <>
      <section aria-label={W.nowAndNext}>
        <List variant="plain">
          {goal.lines.map((line) => (
            <LineRow key={line.id} goal={goal} line={line} size="lg" />
          ))}
        </List>
        <SetMarkButton goal={goal} />
      </section>
      <GoalTodos goal={goal} title={W.todos} todos={goal.todos} />
    </>
  );
}

export function GoalPageG2({ goal, view }: { goal: Goal; view: GoalPageView }) {
  const { back, swap } = useGoalsMock();
  return (
    <>
      <PageHeader areas={goal.areas} onBack={back} action={<OptionsButton goal={goal} />} />
      <div className={styles.page}>
        <WhyHero goal={goal} />
        <StopNote goal={goal} />
        {isNew(goal) && goal.history.length === 0 ? (
          <NowView goal={goal} />
        ) : (
          <ViewTabs
            views={VIEWS}
            value={view}
            label={W.views}
            onValueChange={(next) => swap(goal.id, next as GoalPageView)}
            renderPanel={(shown) => (
              <div className={styles.view}>
                {shown === "now" && <NowView goal={goal} />}
                {shown === "linked" && <LinksList goal={goal} />}
                {shown === "history" && <GoalHistory goal={goal} />}
              </div>
            )}
          />
        )}
      </div>
    </>
  );
}
