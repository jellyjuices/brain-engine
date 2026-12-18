import styles from "./date-chip.module.css";
import { PauseIcon, PlayIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { Chip } from "@/components/chip/chip.tsx";
import { clock } from "@/components/voice-recorder/levels.ts";
import { copy } from "@/content/index.ts";
import { keepFocus } from "./keep-focus.ts";

export function VoiceChip({
  seconds,
  audio,
  onRemove,
}: {
  seconds: number;
  audio: Blob;
  onRemove: () => void;
}) {
  const [left, setLeft] = useState<number | null>(null);
  const player = useRef<HTMLAudioElement | null>(null);
  const url = useRef<string | null>(null);
  const playing = left !== null;

  useEffect(
    () => () => {
      player.current?.pause();
      if (url.current) URL.revokeObjectURL(url.current);
    },
    [],
  );

  function made() {
    if (player.current) return player.current;
    url.current = URL.createObjectURL(audio);
    const made = new Audio(url.current);
    made.addEventListener("timeupdate", () => {
      if (!made.paused) setLeft(Math.max(0, seconds - Math.floor(made.currentTime)));
    });
    made.addEventListener("ended", () => setLeft(null));
    player.current = made;
    return made;
  }

  function toggle() {
    const sound = made();
    if (playing) {
      sound.pause();
      setLeft(null);
    } else {
      setLeft(Math.max(0, seconds - Math.floor(sound.currentTime)));
      void sound.play().catch(() => setLeft(null));
    }
  }

  return (
    <div className={styles.dateChip} onPointerDown={keepFocus} onMouseDown={keepFocus}>
      <Chip
        variant="accent"
        icon={playing ? PauseIcon : PlayIcon}
        label={clock(playing ? left : seconds)}
        ariaLabel={playing ? copy.voice.pausePlay : copy.voice.play}
        onClick={toggle}
        onRemove={onRemove}
        removeLabel={copy.voice.removeAudio}
      />
    </div>
  );
}
