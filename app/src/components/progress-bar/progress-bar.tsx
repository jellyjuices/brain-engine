import { Progress } from "goose-ds";
import { percentOf } from "@/lib/design/percent.ts";
import styles from "./progress-bar.module.css";

export type ProgressBarProps = {
  label: string;
  done: number;
  total: number;
};

export const ProgressBar = ({ label, done, total }: ProgressBarProps) => {
  const percent = percentOf(done, total);
  return (
    <Progress
      className={styles.progress}
      value={percent}
      aria-label={label}
      aria-valuetext={`${percent}%`}
    />
  );
};
