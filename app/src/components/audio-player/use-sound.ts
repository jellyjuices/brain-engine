import { useEffect, useRef, useState } from "react";

export type Sound = {
  key: string | Blob;
  audio: HTMLAudioElement;
  playing: boolean;
  at: number;
  duration: number;
};

export function useSound(key: string | Blob, load: () => Promise<Blob | null>): Sound | null {
  const [sound, setSound] = useState<Sound | null>(null);
  const loader = useRef(load);
  useEffect(() => {
    loader.current = load;
  });

  useEffect(() => {
    const open = new AbortController();
    const { signal } = open;

    function start(recording: Blob | null) {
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
      setSound({ key, audio, playing: false, at: 0, duration: audio.duration });
    }

    void loader.current().then(start);
    return () => open.abort();
  }, [key]);

  return sound?.key === key ? sound : null;
}
