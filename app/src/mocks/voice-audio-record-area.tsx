import input from "@/components/add-input/add-input.module.css";
import styles from "./voice-audio.module.css";
import clsx from "clsx";
import { VOICE_WORDS } from "./voice-audio-data.ts";
import { clock } from "./voice-audio-levels.ts";
import { SoundWave } from "./voice-audio-wave.tsx";

export function RecordArea({
  step,
  seconds,
  levels,
}: {
  step: "recording" | "paused" | "working";
  seconds: number;
  levels: number[];
}) {
  const working = step === "working";
  return (
    <div className={clsx(input.addInput, input.addInputJournal, styles.recordArea)} role="status">
      <p className={clsx(styles.recordState, step === "paused" && styles.isPaused)}>
        {!working && <span className={styles.dot} />}
        {working ? VOICE_WORDS.working : clock(seconds)}
        {step === "paused" && ` · ${VOICE_WORDS.paused}`}
      </p>
      <SoundWave levels={levels} quiet={step !== "recording"} />
    </div>
  );
}
