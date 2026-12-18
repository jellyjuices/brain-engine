import { Switch as GooseSwitch } from "goose-ds";
import styles from "./switch.module.css";

export function Switch({
  on,
  labelledBy,
  onToggle,
}: {
  on: boolean;
  labelledBy: string;
  onToggle: () => void;
}) {
  return (
    <GooseSwitch
      className={styles.switch}
      checked={on}
      aria-labelledby={labelledBy}
      onCheckedChange={() => onToggle()}
    />
  );
}
