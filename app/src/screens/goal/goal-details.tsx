import { useState } from "react";
import { PencilSimpleIcon, PlusIcon } from "@phosphor-icons/react";
import type { GoalView } from "@shared/todos/index.ts";
import { Button } from "@/components/button/button.tsx";
import { Markdown } from "@/components/markdown/markdown.tsx";
import type { StoredNote } from "@/lib/notes/model.ts";
import { GoalDetailsEditor } from "./goal-details-editor.tsx";
import { GoalSection } from "./goal-section.tsx";
import styles from "./goal.module.css";
import { copy } from "@/content/index.ts";

export function GoalDetails({ goal, notes }: { goal: GoalView; notes: StoredNote[] | null }) {
  const [editing, setEditing] = useState(false);
  const has = goal.notes.trim() !== "";
  if (editing)
    return (
      <GoalSection title={copy.goals.fields.details}>
        <GoalDetailsEditor goal={goal} notes={notes ?? []} onClose={() => setEditing(false)} />
      </GoalSection>
    );
  const open = (
    <div className={styles.add}>
      <Button
        variant="outlined"
        icon={has ? PencilSimpleIcon : PlusIcon}
        block
        onClick={() => setEditing(true)}
      >
        {has ? copy.goals.fields.editDetails : copy.goals.fields.addDetails}
      </Button>
    </div>
  );
  if (!has) return open;
  return (
    <GoalSection title={copy.goals.fields.details}>
      <div className={styles.notes}>
        <Markdown src={goal.notes} path={goal.path} />
      </div>
      {open}
    </GoalSection>
  );
}
