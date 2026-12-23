import clsx from "clsx";
import styles from "./goal.module.css";

export interface GoalTextProps {
  text: string;
  quote?: boolean;
  onEdit: () => void;
}

export function GoalText({ text, quote = false, onEdit }: GoalTextProps) {
  return (
    <button
      type="button"
      className={clsx(styles.text, quote ? styles.quote : styles.lines)}
      onClick={onEdit}
    >
      {text}
    </button>
  );
}
