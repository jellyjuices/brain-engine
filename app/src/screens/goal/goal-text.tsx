import clsx from "clsx";
import type { ReactNode } from "react";
import styles from "./goal.module.css";

export interface GoalTextProps {
  label: string;
  onEdit: () => void;
  quiet?: boolean;
  children: ReactNode;
}

export function GoalText({ label, onEdit, quiet = false, children }: GoalTextProps) {
  return (
    <button
      type="button"
      className={clsx(styles.text, quiet && styles.quiet)}
      aria-label={label}
      onClick={onEdit}
    >
      {children}
    </button>
  );
}
