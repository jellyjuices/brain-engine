import styles from "./audio-player.module.css";
import clsx from "clsx";
import { PauseIcon, PlayIcon, XIcon } from "@phosphor-icons/react";
import type { CSSProperties, ReactNode } from "react";
import { IconButton } from "@/components/icon-button/icon-button.tsx";
import { clock, stillWave } from "@/components/voice-recorder/levels.ts";
import { SoundWave } from "@/components/voice-recorder/sound-wave.tsx";
import { copy } from "@/content/index.ts";
import { fetchRecording } from "@/lib/sync/recording.ts";
import { useSound, type Sound } from "./use-sound.ts";

const SHAPE = stillWave(0.9, 400);
const HEIGHT = "2.5rem";

function Player({
  sound,
  known,
  onRemove,
}: {
  sound: Sound;
  known?: number;
  onRemove?: () => void;
}) {
  const { audio, playing, at } = sound;
  const duration = Number.isFinite(sound.duration) && sound.duration > 0 ? sound.duration : known;
  const hasLength = duration !== undefined && duration > 0;
  const played = hasLength ? Math.min(100, (at / duration) * 100) : 0;
  const time = clock(hasLength ? Math.ceil(Math.max(0, duration - at)) : Math.floor(at));

  function toggle() {
    if (playing) audio.pause();
    else audio.play().catch(() => audio.pause());
  }

  return (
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
      {onRemove && (
        <IconButton icon={XIcon} label={copy.voice.removeAudio} size="sm" onClick={onRemove} />
      )}
    </section>
  );
}

export function AudioPlayer({ path, children }: { path: string; children?: ReactNode }) {
  const sound = useSound(path, () => fetchRecording(path));
  if (!sound) return null;
  return (
    <>
      <Player sound={sound} />
      {children}
    </>
  );
}

export function RecordedPlayer({
  audio,
  seconds,
  onRemove,
}: {
  audio: Blob;
  seconds: number;
  onRemove: () => void;
}) {
  const sound = useSound(audio, () => Promise.resolve(audio));
  if (!sound) return null;
  return <Player sound={sound} known={seconds} onRemove={onRemove} />;
}
