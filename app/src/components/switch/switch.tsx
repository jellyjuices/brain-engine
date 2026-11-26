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
    <button
      className={styles.switch}
      type="button"
      role="switch"
      aria-checked={on}
      aria-labelledby={labelledBy}
      onClick={onToggle}
    />
  );
}
