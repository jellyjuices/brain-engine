import { TimerIcon } from "@/components/icons/phosphor/index.ts";
import clsx from "clsx";
import { Icon } from "@/components/icon/icon.tsx";
import { ProgressBar } from "@/components/progress-bar/progress-bar.tsx";
import { copy } from "@/content/index.ts";
import styles from "./pair-code.module.css";

const LAST_SECONDS = 60;

export function PairTime({ left, total }: { left: number; total: number }) {
  const last = left <= LAST_SECONDS;
  const words = last
    ? copy.devices.secondsLeft(left)
    : copy.devices.minutesLeft(Math.ceil(left / 60));
  return (
    <div className={styles.time}>
      <ProgressBar
        label={copy.devices.time}
        valueText={words}
        done={left}
        total={total}
        tone={last ? "alert" : "default"}
        countdown
      />
      <p className={clsx(styles.timeText, last && styles.isLast)}>
        {last && <Icon icon={TimerIcon} weight="bold" />}
        {words}
      </p>
    </div>
  );
}
