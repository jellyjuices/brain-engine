import styles from "./voice-audio.module.css";
import { PauseIcon, PlayIcon } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { IconButton } from "@/components/icon-button/icon-button.tsx";
import { VOICE_WORDS } from "./voice-audio-data.ts";
import { clock } from "./voice-audio-levels.ts";
import { SoundWave } from "./voice-audio-wave.tsx";

const SHAPE = Array.from({ length: 48 }, (_, i) =>
  Math.max(0.08, Math.abs(Math.sin(i * 0.7) * Math.cos(i * 0.23)) * 0.9),
);
const HEIGHT = "2.5rem";

export function AudioPlayer({ seconds }: { seconds: number }) {
  const [playing, setPlaying] = useState(false);
  const [at, setAt] = useState(0);
  const shown = playing || at > 0 ? seconds - at : seconds;

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      setAt((now) => (now + 1 >= seconds ? 0 : now + 1));
      if (at + 1 >= seconds) setPlaying(false);
    }, 1000);
    return () => clearInterval(timer);
  }, [playing, seconds, at]);

  return (
    <section className={styles.player} aria-label={VOICE_WORDS.recordingOf(clock(seconds))}>
      <IconButton
        icon={playing ? PauseIcon : PlayIcon}
        label={playing ? VOICE_WORDS.stop : VOICE_WORDS.play}
        variant="primary"
        onClick={() => setPlaying((p) => !p)}
      />
      <div className={styles.playerTrack}>
        <SoundWave levels={SHAPE} quiet height={HEIGHT} />
        <div
          style={{
            position: "absolute",
            inset: 0,
            clipPath: `inset(0 ${100 - (at / seconds) * 100}% 0 0)`,
            transition: at === 0 ? "none" : "clip-path 1s linear",
          }}
        >
          <SoundWave levels={SHAPE} height={HEIGHT} />
        </div>
      </div>
      <span className={styles.playerTime}>{clock(Math.max(0, shown))}</span>
    </section>
  );
}
