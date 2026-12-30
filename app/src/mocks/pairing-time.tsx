import { TimerIcon } from "@/components/icons/phosphor/index.ts";
import clsx from "clsx";
import { Icon } from "@/components/icon/icon.tsx";
import styles from "@/components/pair-code/pair-code.module.css";
import { ProgressBar } from "@/components/progress-bar/progress-bar.tsx";
import { CODE_SECONDS, LAST_SECONDS, PAIR_WORDS } from "./pairing-data.ts";

export function PairingTime({ left }: { left: number }) {
  const last = left <= LAST_SECONDS;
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
