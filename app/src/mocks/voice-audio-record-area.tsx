import styles from "./voice-audio.module.css";
import clsx from "clsx";
import { VOICE_WORDS } from "./voice-audio-data.ts";
import { clock } from "./voice-audio-levels.ts";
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
  wave: { level: number; tick: number };
}) {
  const working = step === "working";
  return (
    <div className={styles.recordArea} role="status">
      <p className={clsx(styles.recordState, step === "paused" && styles.isPaused)}>
        {!working && <span className={styles.dot} />}
        {working ? VOICE_WORDS.working : clock(seconds)}
        {step === "paused" && ` · ${VOICE_WORDS.paused}`}
      </p>
      <SoundWave
        level={working ? 0 : wave.level}
        tick={wave.tick}
        quiet={step !== "recording"}
        height="4rem"
      />
      <LiveWords hearing={step === "recording" && wave.level > HEARING} />
    </div>
  );
}
