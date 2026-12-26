import { EmptyState, type EmptyStateProps } from "@/components/empty-state/empty-state.tsx";
import styles from "./intake.module.css";

export function IntakeEmpty(props: EmptyStateProps) {
  return (
    <div className={styles.body}>
      <EmptyState {...props} />
    </div>
  );
}
