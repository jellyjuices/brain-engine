import { ArrowRightIcon, CalendarBlankIcon, CheckIcon, PlusIcon } from "@phosphor-icons/react";
import clsx from "clsx";
import { Icon } from "@/components/icon/icon.tsx";
import visually from "@/components/visually-hidden/visually-hidden.module.css";
import { isCount, needsNext } from "./goals-lines.ts";
import type { Line } from "./goals-types.ts";
import { GOALS_WORDS } from "./goals-words.ts";
import styles from "./goals-line.module.css";

const MOST_PIPS = 24;

function markIcon(line: Line) {
  if (needsNext(line)) return CheckIcon;
  if (isCount(line)) return PlusIcon;
  return line.kind === "period" ? CalendarBlankIcon : undefined;
}

export function LineMark({ line }: { line: Line }) {
  const glyph = markIcon(line);
  return (
    <span className={clsx(styles.mark, needsNext(line) && styles.isHit)} aria-hidden>
      {glyph && <Icon icon={glyph} />}
    </span>
  );
}

export function LinePips({ line }: { line: Line }) {
  if (!isCount(line) || line.total > MOST_PIPS) return null;
  return (
    <span className={styles.pips} aria-hidden>
      {Array.from({ length: line.total }, (_, i) => (
        <span key={i} className={clsx(styles.pip, i < line.done && styles.isFull)} />
      ))}
    </span>
  );
}

export function NextNumber({ value }: { value: string }) {
  return (
    <span className={styles.next}>
      <Icon icon={ArrowRightIcon} />
      <span className={visually.hidden}>{GOALS_WORDS.next} </span>
      {value}
    </span>
  );
}
