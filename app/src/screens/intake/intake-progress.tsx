import { ProgressBar } from "@/components/progress-bar/progress-bar.tsx";
import { copy } from "@/content/index.ts";
import styles from "./intake.module.css";

export function IntakeProgress({
  phase,
  at,
  total,
}: {
  phase?: string;
  at: number;
  total: number;
}) {
  const label = phase ? copy.intake.phase(phase, at + 1, total) : copy.intake.allPhases(total);
  return (
    <div className={styles.progress}>
      <ProgressBar label={label} done={at} total={total} />
      {phase && (
        <p key={phase} className={styles.top}>
          {phase}
        </p>
      )}
    </div>
  );
}
