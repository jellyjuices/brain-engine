import styles from "./voice-audio.module.css";
import clsx from "clsx";
import { VOICE_WORDS } from "./voice-audio-data.ts";
import { clock, stillWave, type Wave } from "./voice-audio-levels.ts";
import { SoundWave } from "./voice-audio-wave.tsx";

export function RecordArea({
  step,
  seconds,
  wave,
}: {
  step: "recording" | "paused" | "working";
  seconds: number;
  wave: Wave;
}) {
  const working = step === "working";
  return (
    <div className={styles.recordArea} role="status">
      <p className={clsx(styles.recordState, step === "paused" && styles.isPaused)}>
        {!working && <span className={styles.dot} />}
        {working ? VOICE_WORDS.working : clock(seconds)}
        {step === "paused" && ` · ${VOICE_WORDS.paused}`}
      </p>
      <div className={styles.waveFill}>
        <SoundWave
          wave={working ? stillWave(0) : wave}
          quiet={step !== "recording"}
          height="100%"
        />
      </div>
    </div>
  );
}
