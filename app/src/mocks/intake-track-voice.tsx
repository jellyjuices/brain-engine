import { useState } from "react";
import { MicrophoneIcon, StopIcon } from "@phosphor-icons/react";
import { useSeconds } from "@/components/add-panel/use-voice-parts.ts";
import { ToolbarButton } from "@/components/toolbar/toolbar-button.tsx";
import { clock, useLevels, type Heard, type Wave } from "@/components/voice-recorder/levels.ts";
import { SoundWave } from "@/components/voice-recorder/sound-wave.tsx";
import { copy } from "@/content/index.ts";
import styles from "./intake-track-room.module.css";

function sampleSpeech(): Heard {
  const time = performance.now() / 1000;
  const swing = Math.sin(time * 9) * Math.sin(time * 2.3) * 0.8;
  return { level: Math.abs(swing), swing };
}

export function useSampleVoice(onSaid: () => void) {
  const [recording, setRecording] = useState(false);
  const time = useSeconds(recording);
  const wave = useLevels(recording ? sampleSpeech : null, false);

  function toggle() {
    if (recording) onSaid();
    else time.restart();
    setRecording(!recording);
  }

  return { recording, seconds: time.seconds, wave, toggle };
}

export function SpeakButton({ recording, onClick }: { recording: boolean; onClick: () => void }) {
  return (
    <ToolbarButton
      icon={recording ? StopIcon : MicrophoneIcon}
      label={recording ? copy.voice.stop : copy.voice.speak}
      pressed={recording}
      onClick={onClick}
    />
  );
}

export function RecordingLine({ seconds, wave }: { seconds: number; wave: Wave }) {
  const time = clock(seconds);
  return (
    <div className={styles.recording} role="timer" aria-label={copy.voice.recordingOf(time)}>
      <span>{time}</span>
      <SoundWave wave={wave} height="2rem" />
    </div>
  );
}
