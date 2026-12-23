import styles from "./progress-bar.module.css";
import { Progress } from "radix-ui";
import { percentOf } from "@/lib/design/percent.ts";

export type ProgressBarProps = {
  label: string;
  done: number;
  total: number;
};

export const ProgressBar = ({ label, done, total }: ProgressBarProps) => {
  const percent = percentOf(done, total);
  return (
    <Progress.Root
      className={styles.track}
      value={percent}
      aria-label={label}
      getValueLabel={(value) => `${value}%`}
    >
      <Progress.Indicator className={styles.fillBar} style={{ width: `${percent}%` }} />
    </Progress.Root>
  );
};
