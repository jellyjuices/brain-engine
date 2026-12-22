import { DotsThreeIcon, HeartIcon, PlusIcon, TargetIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { IconButton } from "@/components/icon-button/icon-button.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { TimelineEntry } from "@/components/timeline-entry/timeline-entry.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { kindLook } from "@/lib/notes/kinds.ts";
import { useGoalsMock } from "./goals-context.ts";
import { dayLabel } from "./goals-dates.ts";
import { stopWords } from "./goals-row.tsx";
import type { Goal } from "./goals-types.ts";
import { GOALS_WORDS as W } from "./goals-words.ts";
import styles from "./goals-page.module.css";

export function AddGoalButton() {
  const { ask } = useGoalsMock();
  return (
    <Button
      variant="secondary"
      icon={PlusIcon}
      onClick={() => ask({ kind: "text", field: "goal" })}
    >
      {W.addGoal}
    </Button>
  );
}

export function OptionsButton({ goal }: { goal: Goal }) {
  const { ask } = useGoalsMock();
  return (
    <IconButton
      icon={DotsThreeIcon}
      label={W.options(goal.title)}
      onClick={() => ask({ kind: "options", goalId: goal.id })}
    />
  );
}

export function StopNote({ goal }: { goal: Goal }) {
  const { stop } = useGoalsMock();
  if (!goal.stop) return null;
  return (
    <div className={styles.stopNote}>
      <p>{stopWords(goal)}</p>
      <Button
        variant="outlined"
        size="sm"
        onClick={() => {
          stop(goal.id, undefined);
          toast(W.isActive(goal.title));
        }}
      >
        {W.bringBack}
      </Button>
    </div>
  );
}

export function isNew(goal: Goal) {
  return !goal.why && goal.lines.length === 0 && goal.todos.length === 0;
}

export function FirstRows({ goal }: { goal: Goal }) {
  const { ask } = useGoalsMock();
  const goalId = goal.id;
  return (
    <List>
      <ListRow
        icon={HeartIcon}
        title={W.addWhy}
        onClick={() => ask({ kind: "text", field: "why", goalId })}
      />
      <ListRow icon={TargetIcon} title={W.setMark} onClick={() => ask({ kind: "mark", goalId })} />
      <ListRow
        icon={kindLook("todo").icon}
        title={W.addTodo}
        onClick={() => ask({ kind: "text", field: "todo", goalId })}
      />
    </List>
  );
}

export function SetMarkButton({ goal }: { goal: Goal }) {
  const { ask } = useGoalsMock();
  return (
    <div className={styles.add}>
      <Button
        variant="ghost"
        size="sm"
        icon={PlusIcon}
        onClick={() => ask({ kind: "mark", goalId: goal.id })}
      >
        {W.setMark}
      </Button>
    </div>
  );
}

export function GoalHistory({ goal }: { goal: Goal }) {
  const years = [...new Set(goal.history.map((entry) => entry.date.slice(0, 4)))];
  if (years.length === 0) return <EmptyState size="sm" title={W.noHistory} />;
  return years.map((year) => (
    <section key={year} aria-label={year}>
      <SectionHeader title={year} />
      {goal.history
        .filter((entry) => entry.date.startsWith(year))
        .map((entry) => (
          <TimelineEntry
            key={`${entry.date} ${entry.text}`}
            date={entry.date}
            dateLabel={dayLabel(entry.date)}
            kind={entry.kind}
            text={entry.text}
            before={entry.words}
          />
        ))}
    </section>
  ));
}
