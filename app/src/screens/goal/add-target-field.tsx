import { PlusIcon } from "@phosphor-icons/react";
import { useState } from "react";
import type { GoalView } from "@shared/todos/index.ts";
import { IconButton } from "@/components/icon-button/icon-button.tsx";
import { TextField } from "@/components/field/text-field.tsx";
import { addTarget } from "@/flows/goal-fields-flow.ts";
import styles from "./goal.module.css";
import { copy } from "@/content/index.ts";

export function AddTargetField({ goal }: { goal: GoalView }) {
  const [text, setText] = useState("");
  const ready = text.trim() !== "";

  function add() {
    if (!ready) return;
    const typed = text.trim();
    setText("");
    void addTarget(goal, typed);
  }

  return (
    <div className={styles.addTarget}>
      <TextField
        label={copy.goals.addTarget}
        hideLabel
        placeholder={copy.goals.targetPlaceholder}
        enterKeyHint="done"
        value={text}
        onChange={setText}
        onEnter={add}
      />
      <IconButton
        icon={PlusIcon}
        label={copy.goals.addTarget}
        variant="secondary"
        disabled={!ready}
        onClick={add}
      />
    </div>
  );
}
