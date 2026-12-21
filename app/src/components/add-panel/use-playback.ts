import { useEffect, useRef, useState } from "react";

type Sound = { audio: HTMLAudioElement; url: string };

export function usePlayback(sofar: () => Promise<Blob | null> | undefined) {
  const [playing, setPlaying] = useState(false);
  const sound = useRef<Sound | null>(null);
  const turn = useRef(0);

  function stop() {
    turn.current++;
    const old = sound.current;
    sound.current = null;
    if (old) {
      old.audio.pause();
      URL.revokeObjectURL(old.url);
    }
    setPlaying(false);
  }

  async function toggle() {
    if (playing) return stop();
    const mine = ++turn.current;
    setPlaying(true);
    const blob = await sofar();
    if (mine !== turn.current) return;
    if (!blob) return stop();
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    audio.addEventListener("ended", stop);
    sound.current = { audio, url };
    audio.play().catch(stop);
  }

  useEffect(
    () => () => {
      turn.current++;
      sound.current?.audio.pause();
      if (sound.current) URL.revokeObjectURL(sound.current.url);
    },
    [],
  );

  return { playing, toggle, stop };
}
