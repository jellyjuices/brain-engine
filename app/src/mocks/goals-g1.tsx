import { ClockCounterClockwiseIcon } from "@phosphor-icons/react";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { ActionList, firstTodo } from "./goals-actions.tsx";
import { useGoalsMock } from "./goals-context.ts";
import { dayLabel } from "./goals-dates.ts";
import { NextAction, WhyLine } from "./goals-g1-parts.tsx";
import { LineRow } from "./goals-line-row.tsx";
import { LinksPanel } from "./goals-links-view.tsx";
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
import type { Goal } from "./goals-types.ts";
import { GOALS_WORDS as W } from "./goals-words.ts";
import styles from "./goals-page.module.css";

export function GoalsPageG1() {
  const { active } = useGoalsMock();
  const hasAction = active.some((goal) => firstTodo(goal));
  return (
    <>
      <PageHeader title={W.title} action={<AddGoalButton />} />
      <div className={styles.page}>
        {active.length === 0 && <EmptyState title={W.noneTitle} body={W.noneBody} />}
        {hasAction && (
          <section className={styles.lead} aria-label={W.doNow}>
            <SectionHeader title={W.doNow} />
            <ActionList />
          </section>
        )}
        {active.length > 0 && <GoalsList title={W.yourGoals} goals={active} />}
        <StoppedLink />
      </div>
    </>
  );
}

function GoalBodyG1({ goal }: { goal: Goal }) {
  const { open } = useGoalsMock();
  const next = goal.stop ? undefined : firstTodo(goal);
  const rest = goal.todos.filter((todo) => todo !== next);
  return (
    <>
      {next && <NextAction goal={goal} todo={next} />}
      {goal.lines.length > 0 && (
        <section aria-label={W.nowAndNext}>
          <SectionHeader title={W.nowAndNext} />
          <List variant="plain">
            {goal.lines.map((line) => (
              <LineRow key={line.id} goal={goal} line={line} />
            ))}
          </List>
          <SetMarkButton goal={goal} />
        </section>
      )}
      {isNew(goal) ? (
        !goal.stop && <FirstRows goal={goal} />
      ) : (
        <GoalTodos goal={goal} title={next ? W.moreTodos : W.todos} todos={rest} />
      )}
      {!isNew(goal) && goal.lines.length === 0 && <SetMarkButton goal={goal} />}
      <LinksPanel goal={goal} />
      {goal.history.length > 0 && (
        <List>
          <ListRow
            icon={ClockCounterClockwiseIcon}
            title={W.history}
            end={goal.history.length}
            chevron
            onClick={() => open(goal.id, "history")}
          />
        </List>
      )}
    </>
  );
}

export function GoalPageG1({ goal, history }: { goal: Goal; history: boolean }) {
  const { back } = useGoalsMock();
  if (history)
    return (
      <>
        <PageHeader title={W.history} kicker={goal.title} areas={goal.areas} onBack={back} />
        <div className={styles.page}>
          <GoalHistory goal={goal} />
        </div>
      </>
    );
  return (
    <>
      <PageHeader
        title={goal.title}
        kicker={goal.date && !goal.stop ? W.by(dayLabel(goal.date)) : undefined}
        areas={goal.areas}
        onBack={back}
        action={<OptionsButton goal={goal} />}
      />
      <div className={styles.page}>
        <StopNote goal={goal} />
        <WhyLine goal={goal} />
        <GoalBodyG1 goal={goal} />
      </div>
    </>
  );
}
