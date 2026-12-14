import styles from "./voice-audio.module.css";
import clsx from "clsx";
import type { CSSProperties } from "react";
import type { Wave } from "./voice-audio-levels.ts";

export function SoundWave({
  wave,
  quiet = false,
  tiny = false,
  height = "6rem",
}: {
  wave: Wave;
  quiet?: boolean;
  tiny?: boolean;
  height?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={clsx(styles.wave, tiny && styles.isTiny, quiet && styles.isQuiet)}
      style={{ height, "--slide": 1 - wave.offset } as CSSProperties}
    >
      {wave.peaks.map((peak, i) => (
        <span
          key={i}
          className={styles.pill}
          style={{ "--lift": `${(peak.height * 100).toFixed(1)}%` } as CSSProperties}
        />
      ))}
    </div>
  );
}
