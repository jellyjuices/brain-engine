import { useEffect, useRef, useState } from "react";
import { PauseIcon, PlayIcon } from "@phosphor-icons/react";
import { clock, stillWave } from "@/components/voice-recorder/levels.ts";
import { SoundWave } from "@/components/voice-recorder/sound-wave.tsx";
import { IconButton } from "@/components/icon-button/icon-button.tsx";
import { copy } from "@/content/index.ts";
import { fetchRecording } from "@/lib/sync/recording.ts";
import styles from "./audio-player.module.css";

const SHAPE = stillWave(0.9, 400);
const HEIGHT = "2.5rem";

export function AudioPlayer({ path }: { path: string }) {
  const [blob, setBlob] = useState<Blob | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [at, setAt] = useState(0);
  const [duration, setDuration] = useState<number>(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const loadedRef = useRef(false);

  useEffect(() => {
    let alive = true;
    setPlaying(false);
    setAt(0);
    setDuration(0);
    void fetchRecording(path).then((b) => {
      if (!alive) return;
      if (!b) {
        setBlob(null);
        return;
      }
      setBlob(b);
      const u = URL.createObjectURL(b);
      setUrl(u);
    });
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [path]);

  useEffect(() => {
    if (!url) return;
    const audio = document.createElement("audio");
    audio.src = url;
    audioRef.current = audio;
    loadedRef.current = false;
    const onCanPlay = () => {
      if (!loadedRef.current) {
        loadedRef.current = true;
        setDuration(audio.duration);
      }
    };
    const onTimeUpdate = () => {
      setAt(audio.currentTime);
    };
    const onEnded = () => {
      setPlaying(false);
      setAt(0);
      if (audioRef.current) audioRef.current.currentTime = 0;
    };
    const onError = () => {
      setDuration(NaN);
    };
    audio.addEventListener("canplaythrough", onCanPlay, { once: true });
    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("error", onError);
    return () => {
      audio.removeEventListener("canplaythrough", onCanPlay);
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("error", onError);
    };
  }, [url]);

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      void audio.pause();
      setPlaying(false);
    } else {
      void audio.play();
      setPlaying(true);
    }
  };

  const shown = playing || at > 0 ? duration - at : duration;
  const isFinite = Number.isFinite(duration) && duration > 0;
  const playedPct = isFinite && duration > 0 ? (at / duration) * 100 : 0;
  const timeText = isFinite ? clock(Math.max(0, shown)) : clock(Math.max(0, at));
  const isStart = at === 0 && !playing;

  if (!blob) return null;

  return (
    <section className={styles.player} aria-label={copy.voice.recordingOf(timeText)}>
      <IconButton
        icon={playing ? PauseIcon : PlayIcon}
        label={playing ? copy.voice.pausePlay : copy.voice.play}
        variant="primary"
        onClick={toggle}
      />
      <div className={styles.playerTrack}>
        <SoundWave wave={SHAPE} quiet tiny height={HEIGHT} />
        <div
          className={`${styles.played} ${isStart ? styles.isStart : ""}`}
          style={
            {
              position: "absolute",
              inset: 0,
              ["--played"]: `${playedPct}%`,
            } as React.CSSProperties
          }
        >
          <SoundWave wave={SHAPE} tiny height={HEIGHT} />
        </div>
      </div>
      <span className={styles.playerTime}>{timeText}</span>
    </section>
  );
}
