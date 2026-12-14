import styles from "./voice-audio.module.css";
import clsx from "clsx";
import { VOICE_WORDS } from "./voice-audio-data.ts";
import { clock, stillWave, type Wave } from "./voice-audio-levels.ts";
import { LiveWords } from "./voice-audio-live-words.tsx";
import { SoundWave } from "./voice-audio-wave.tsx";

const HEARING = 0.05;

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
      <SoundWave wave={working ? stillWave(0) : wave} quiet={step !== "recording"} height="5rem" />
      <LiveWords hearing={step === "recording" && wave.level > HEARING} />
    </div>
  );
}
