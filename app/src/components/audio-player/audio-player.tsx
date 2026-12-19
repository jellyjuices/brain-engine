import styles from "./audio-player.module.css";
import clsx from "clsx";
import { PauseIcon, PlayIcon } from "@phosphor-icons/react";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { IconButton } from "@/components/icon-button/icon-button.tsx";
import { clock, stillWave } from "@/components/voice-recorder/levels.ts";
import { SoundWave } from "@/components/voice-recorder/sound-wave.tsx";
import { copy } from "@/content/index.ts";
import { fetchRecording } from "@/lib/sync/recording.ts";

const SHAPE = stillWave(0.9, 400);
const HEIGHT = "2.5rem";

type Sound = {
  path: string;
  audio: HTMLAudioElement;
  playing: boolean;
  at: number;
  duration: number;
};

export function AudioPlayer({ path, children }: { path: string; children?: ReactNode }) {
  const [sound, setSound] = useState<Sound | null>(null);

  useEffect(() => {
    const open = new AbortController();
    const { signal } = open;

    function load(recording: Blob | null) {
      if (!recording || signal.aborted) return;
      const url = URL.createObjectURL(recording);
      const audio = new Audio(url);
      signal.addEventListener("abort", () => {
        audio.pause();
        URL.revokeObjectURL(url);
      });

      function update(event: string, read: () => Partial<Sound>) {
        audio.addEventListener(event, () => {
          const change = read();
          if (!signal.aborted) setSound((now) => now && { ...now, ...change });
        });
      }
      update("play", () => ({ playing: true }));
      update("pause", () => ({ playing: false }));
      update("timeupdate", () => ({ at: audio.currentTime }));
      update("durationchange", () => ({ duration: audio.duration }));
      update("ended", () => {
        audio.currentTime = 0;
        return { playing: false, at: 0 };
      });
      audio.addEventListener("error", () => audio.pause());
      setSound({ path, audio, playing: false, at: 0, duration: audio.duration });
    }

    void fetchRecording(path).then(load);
    return () => open.abort();
  }, [path]);

  if (sound?.path !== path) return null;
  const { audio, playing, at, duration } = sound;
  const hasLength = Number.isFinite(duration) && duration > 0;
  const played = hasLength ? Math.min(100, (at / duration) * 100) : 0;
  const time = clock(hasLength ? Math.ceil(Math.max(0, duration - at)) : Math.floor(at));

  function toggle() {
    if (playing) audio.pause();
    else audio.play().catch(() => audio.pause());
  }

  return (
    <>
      <section className={styles.player} aria-label={copy.voice.recordingOf(time)}>
        <IconButton
          icon={playing ? PauseIcon : PlayIcon}
          label={playing ? copy.voice.pausePlay : copy.voice.play}
          variant="primary"
          onClick={toggle}
        />
        <div className={styles.playerTrack}>
          <SoundWave wave={SHAPE} quiet tiny height={HEIGHT} />
          <div
            className={clsx(styles.played, at === 0 && styles.isStart)}
            style={{ "--played": `${played}%` } as CSSProperties}
          >
            <SoundWave wave={SHAPE} tiny height={HEIGHT} />
          </div>
        </div>
        <span className={styles.playerTime}>{time}</span>
      </section>
      {children}
    </>
  );
}
