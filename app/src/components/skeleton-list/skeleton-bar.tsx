import styles from "./skeleton-list.module.css";

export function SkeletonBar({ width }: { width: string }) {
  return (
    <span className={styles.words}>
      <span className={styles.bar} style={{ inlineSize: width }} />
    </span>
  );
}
