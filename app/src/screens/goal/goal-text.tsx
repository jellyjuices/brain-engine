import clsx from "clsx";
import styles from "./goal.module.css";

export interface GoalTextProps {
  text: string;
  label?: string;
  quote?: boolean;
  onEdit: () => void;
}

export function GoalText({ text, label, quote = false, onEdit }: GoalTextProps) {
  return (
    <button
      type="button"
      className={clsx(styles.text, quote && styles.quote)}
      aria-label={label}
      onClick={onEdit}
    >
      {text}
    </button>
  );
}
