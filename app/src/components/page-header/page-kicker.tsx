import styles from "./page-header.module.css";

export function PageKicker({ kicker, saveState }: { kicker?: string; saveState?: string }) {
  if (!kicker) return null;
  if (!saveState) return <p className={styles.kicker}>{kicker}</p>;
  return (
    <p className={styles.kicker}>
      {kicker} · <span>{saveState}</span>
    </p>
  );
}
