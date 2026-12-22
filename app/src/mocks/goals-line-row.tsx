import { UserIcon } from "@phosphor-icons/react";
import clsx from "clsx";
import { Icon } from "@/components/icon/icon.tsx";
import { useGoalsMock } from "./goals-context.ts";
import { LineMark, LinePips, NextNumber } from "./goals-line-parts.tsx";
import { readLine } from "./goals-lines.ts";
import type { Goal, Line } from "./goals-types.ts";
import styles from "./goals-line.module.css";

export interface LineRowProps {
  goal: Goal;
  line: Line;
  size?: "md" | "lg";
}

export function LineRow({ goal, line, size = "md" }: LineRowProps) {
  const { ask } = useGoalsMock();
  const { now, next, sub } = readLine(line);
  const person = goal.people?.find((p) => p.lineId === line.id);
  return (
    <button
      type="button"
      className={clsx(styles.row, styles[size], !now && !next && styles.isPlain)}
      onClick={() => ask({ kind: "hit", goalId: goal.id, line })}
    >
      <LineMark line={line} />
      <span className={styles.name}>{line.name}</span>
      {(now || next) && (
        <span className={styles.reading}>
          {now && <span className={styles.now}>{now}</span>}
          {next && <NextNumber value={next} />}
        </span>
      )}
      <span className={styles.extra}>
        <LinePips line={line} />
        {sub && <span className={styles.sub}>{sub}</span>}
        {person && (
          <span className={styles.person}>
            <Icon icon={UserIcon} />
            {person.name} · {person.note}
          </span>
        )}
      </span>
    </button>
  );
}
