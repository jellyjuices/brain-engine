import clsx from "clsx";
import type { GoalTarget, GoalView } from "@shared/todos/index.ts";
import { Checkbox } from "@/components/checkbox/checkbox.tsx";
import { editTarget, tickTarget } from "@/lib/flows/goals/target-flow.ts";
import { plainText } from "@/lib/notes/search.ts";
import { openRows } from "@/lib/notes/target-draft.ts";
import styles from "./target-row.module.css";

export function TargetRow({ goal, target }: { goal: GoalView; target: GoalTarget }) {
  const rows = openRows(target);
  const name = plainText(target.text);
  const isGroup = rows.length > 0;
  return (
    <div className={styles.target}>
      <div className={styles.head}>
        {!isGroup && (
          <Checkbox
            checked={false}
            label={name}
            onCheckedChange={() => void tickTarget(goal, target)}
          />
        )}
        <button
          type="button"
          className={clsx(styles.name, isGroup && styles.isGroup)}
          onClick={() => void editTarget(goal, target)}
        >
          {name}
        </button>
      </div>
      {isGroup && (
        <ul className={styles.rows} aria-label={name}>
          {rows.map((row, place) => (
            <li key={`${place} ${row.text}`} className={styles.row}>
              <Checkbox
                checked={false}
                label={plainText(row.text)}
                onCheckedChange={() => void tickTarget(goal, target, row.text)}
              />
              <span className={styles.rowText}>{plainText(row.text)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
