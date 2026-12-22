import clsx from "clsx";
import type { CSSProperties } from "react";
import { PlusIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import glow from "@/components/subgoal-card/subgoal-card.module.css";
import { mixGradient } from "@/lib/design/area-mix.ts";
import { useGoalsMock } from "./goals-context.ts";
import { dayLabel } from "./goals-dates.ts";
import { LinePips, NextNumber } from "./goals-line-parts.tsx";
import { readLine } from "./goals-lines.ts";
import type { Goal } from "./goals-types.ts";
import { GOALS_WORDS as W } from "./goals-words.ts";
import styles from "./goals-feature.module.css";

function AliveLine({ goal }: { goal: Goal }) {
  const line = goal.lines[0];
  if (!line) return null;
  const { now, next } = readLine(line);
  return (
    <div className={styles.alive}>
      <p className={styles.lineName}>{line.name}</p>
      {now && (
        <p className={styles.reading}>
          <span className={styles.now}>{now}</span>
          {next && <NextNumber value={next} />}
        </p>
      )}
      <LinePips line={line} />
    </div>
  );
}

function subWords(goal: Goal) {
  if (goal.isBack) return W.backToday;
  return goal.date && !goal.stop ? W.by(dayLabel(goal.date)) : undefined;
}

export function GoalFeature({ goal, place }: { goal: Goal; place: number }) {
  const { open } = useGoalsMock();
  const when = subWords(goal);
  const lead = place === 0;
  return (
    <article
      className={clsx(
        styles.feature,
        lead && glow.glow,
        lead && styles.lead,
        place > 1 && styles.ruled,
      )}
      style={
        lead && goal.areas.length
          ? ({ "--card-mix": mixGradient(goal.areas) } as CSSProperties)
          : undefined
      }
    >
      <h2 className={goal.why ? styles.name : styles.why}>
        <button type="button" className={styles.open} onClick={() => open(goal.id)}>
          {goal.title}
        </button>
        {when && <span className={styles.when}> · {when}</span>}
      </h2>
      {goal.why && <p className={styles.why}>{goal.why}</p>}
      <AliveLine goal={goal} />
    </article>
  );
}

export function WhyHero({ goal }: { goal: Goal }) {
  const { ask } = useGoalsMock();
  const when = subWords(goal);
  const isBare = !goal.why;
  function onEdit() {
    ask({ kind: "text", field: "why", goalId: goal.id });
  }
  return (
    <div className={styles.hero}>
      <h1 className={isBare ? styles.heroWhy : styles.name}>
        {goal.title}
        {when && <span className={styles.when}> · {when}</span>}
      </h1>
      {goal.why && (
        <button type="button" className={styles.heroWhy} onClick={onEdit}>
          {goal.why}
        </button>
      )}
      {isBare && (goal.lines.length > 0 || goal.todos.length > 0) && (
        <Button variant="ghost" size="sm" icon={PlusIcon} onClick={onEdit}>
          {W.addWhy}
        </Button>
      )}
    </div>
  );
}
