import type { ReactNode } from "react";
import styles from "./goal.module.css";

export interface GoalTextProps {
  label: string;
  onEdit: () => void;
  children: ReactNode;
}

export function GoalText({ label, onEdit, children }: GoalTextProps) {
  return (
    <button type="button" className={styles.text} aria-label={label} onClick={onEdit}>
      {children}
    </button>
  );
}
