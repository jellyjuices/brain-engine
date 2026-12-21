import styles from "./voice-recorder.module.css";
import clsx from "clsx";
import type { LiveWord } from "@/components/add-panel/use-live-words.ts";
import { copy } from "@/content/index.ts";
import { clock, stillWave, type Wave } from "./levels.ts";
import { LiveWords } from "./live-words.tsx";
import { SoundWave } from "./sound-wave.tsx";

export function RecordArea({
  step,
  seconds,
  wave,
  words = [],
}: {
  step: "recording" | "paused" | "working";
  seconds: number;
  wave: Wave;
  words?: LiveWord[];
}) {
  const working = step === "working";
  return (
    <div className={styles.recordArea} role="status">
      <p className={clsx(styles.recordState, step === "paused" && styles.isPaused)}>
        {!working && <span className={styles.dot} />}
        {working ? copy.voice.working : clock(seconds)}
        {step === "paused" && ` · ${copy.voice.paused}`}
      </p>
      <div className={styles.waveFill}>
        <SoundWave
          wave={working ? stillWave(0) : wave}
          quiet={step !== "recording"}
          height="100%"
        />
      </div>
      <LiveWords words={words} />
    </div>
  );
}
