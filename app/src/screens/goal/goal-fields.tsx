import type { GoalView } from "@shared/todos/index.ts";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { saveGoalField } from "@/flows/goal-fields-flow.ts";
import {
  changesField,
  fieldEmpty,
  fieldLabel,
  fieldText,
  GOAL_FIELDS,
  type GoalField,
} from "@/lib/notes/goal-fields.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { goalFieldSheet } from "./goal-field-sheet.tsx";
import styles from "./goal.module.css";

export function GoalFields({ goal, notes }: { goal: GoalView; notes: StoredNote[] | null }) {
  async function change(field: GoalField) {
    const patch = await goalFieldSheet(goal, field, notes ?? []);
    const value = patch?.[field];
    if (!patch || value === undefined || !changesField(goal, field, value)) return;
    const target = { path: goal.path, base: goal.hash ?? "", ...patch };
    await saveGoalField(target, fieldLabel(field), goal.title);
  }
  return (
    <div className={styles.fields}>
      <List>
        {GOAL_FIELDS.map((field) => (
          <ListRow
            key={field}
            title={fieldLabel(field)}
            sub={fieldText(goal, field) || fieldEmpty(field)}
            chevron
            onClick={() => void change(field)}
          />
        ))}
      </List>
    </div>
  );
}
