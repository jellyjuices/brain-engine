import { TimerIcon } from "@phosphor-icons/react";
import clsx from "clsx";
import { Icon } from "@/components/icon/icon.tsx";
import { ProgressBar } from "@/components/progress-bar/progress-bar.tsx";
import { CODE_SECONDS, LAST_SECONDS, PAIR_WORDS } from "./pairing-data.ts";
import styles from "./pairing-code.module.css";

export function PairingTime({ left }: { left: number }) {
  const last = left > 0 && left <= LAST_SECONDS;
  const words = PAIR_WORDS.timeLeft(left);
  return (
    <div className={styles.time}>
      <ProgressBar
        label={PAIR_WORDS.time}
        valueText={words}
        done={left}
        total={CODE_SECONDS}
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
