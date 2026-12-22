import clsx from "clsx";
import { AreaSwatch } from "@/components/area-swatch/area-swatch.tsx";
import { dayLabel } from "./goals-dates.ts";
import { readLine } from "./goals-lines.ts";
import type { Goal } from "./goals-types.ts";
import { GOALS_WORDS as W } from "./goals-words.ts";
import styles from "./goals-row.module.css";

function liveWords(goal: Goal) {
  const line = goal.lines[0];
  if (!line) return undefined;
  const { now } = readLine(line);
  return now ? `${line.name} · ${now}` : line.name;
}

export function stopWords({ stop }: Goal) {
  if (!stop) return undefined;
  const say = { paused: W.backOn, done: W.doneOn, archived: W.archivedOn }[stop.kind];
  return say(dayLabel(stop.date));
}

function dateWords(goal: Goal) {
  if (goal.isBack) return W.backToday;
  return goal.date && dayLabel(goal.date);
}

export function GoalRow({ goal, onOpen }: { goal: Goal; onOpen?: () => void }) {
  const sub = stopWords(goal) ?? liveWords(goal);
  const date = !goal.stop && onOpen && dateWords(goal);
  const inner = (
    <>
      <AreaSwatch areas={goal.areas.length ? goal.areas : ["general"]} shape="kind-goal" />
      <span className={styles.main}>
        <span className={styles.title}>{goal.title}</span>
        {sub && <span className={styles.sub}>{sub}</span>}
      </span>
      {date && <span className={styles.date}>{date}</span>}
    </>
  );
  if (!onOpen) return <div className={clsx(styles.row, styles.isOrdering)}>{inner}</div>;
  return (
    <button type="button" className={styles.row} onClick={onOpen}>
      {inner}
    </button>
  );
}
