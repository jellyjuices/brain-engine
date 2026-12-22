import clsx from "clsx";
import { Checkbox } from "@/components/checkbox/checkbox.tsx";
import { useGoalsMock } from "./goals-context.ts";
import { LineItemRow, PersonNote } from "./goals-line-parts.tsx";
import type { Goal, Line } from "./goals-types.ts";
import { useLineSteps } from "./use-line-steps.ts";
import styles from "./goals-line.module.css";

export interface LineRowProps {
  goal: Goal;
  line: Line;
}

export function LineRow({ goal, line }: LineRowProps) {
  const { ask } = useGoalsMock();
  const { finish, finishRow } = useLineSteps(goal, line);
  const person = goal.people?.find((p) => p.lineId === line.id);
  const hasRows = line.rows.length > 0;
  return (
    <div className={styles.line}>
      <div className={styles.head}>
        {!hasRows && <Checkbox checked={false} label={line.name} onCheckedChange={finish} />}
        <button
          type="button"
          className={clsx(styles.name, hasRows && styles.isGroup)}
          onClick={() => ask({ kind: "line", goalId: goal.id, line })}
        >
          {line.name}
          {person && <PersonNote person={person} />}
        </button>
      </div>
      {hasRows && (
        <ul className={styles.items}>
          {line.rows.map((row) => (
            <LineItemRow key={row.id} text={row.text} onFinish={() => finishRow(row)} />
          ))}
        </ul>
      )}
    </div>
  );
}
