import { clock, stillWave, type Wave } from "@/components/voice-recorder/levels.ts";
import { SoundWave } from "@/components/voice-recorder/sound-wave.tsx";
import { copy } from "@/content/index.ts";
import styles from "./intake.module.css";

export function IntakeRecording({
  seconds,
  wave,
  working,
}: {
  seconds: number;
  wave: Wave;
  working: boolean;
}) {
  const time = clock(seconds);
  return (
    <div
      className={styles.recording}
      role="timer"
      aria-label={working ? copy.voice.working : copy.voice.recordingOf(time)}
    >
      <span>{working ? copy.voice.working : time}</span>
      <SoundWave wave={working ? stillWave(0) : wave} quiet={working} height="2rem" />
    </div>
  );
}
