import clsx from "clsx";
import { Progress } from "goose-ds";
import { percentOf } from "@/lib/design/percent.ts";
import styles from "./progress-bar.module.css";

export type ProgressBarProps = {
  label: string;
  done: number;
  total: number;
  valueText?: string;
  tone?: "default" | "alert";
  countdown?: boolean;
};

export const ProgressBar = ({
  label,
  done,
  total,
  valueText,
  tone = "default",
  countdown = false,
}: ProgressBarProps) => {
  const percent = percentOf(done, total);
  return (
    <Progress
      className={clsx(
        styles.progress,
        tone === "alert" && styles.alert,
        countdown && styles.countdown,
      )}
      value={countdown ? (done / total) * 100 : percent}
      aria-label={label}
      aria-valuetext={valueText ?? `${percent}%`}
    />
  );
};
