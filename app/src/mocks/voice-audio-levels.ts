import { useEffect, useRef, useState } from "react";

const BARS = 24;
const STEP = 50;
const GATE = 0.06;
const EASE = 0.35;
const DRIFT = 0.35;

function gated(level: number) {
  return level < GATE ? 0 : (level - GATE) / (1 - GATE);
}

function useMic(live: boolean) {
  const read = useRef<(() => number) | null>(null);
  useEffect(() => {
    if (!live || !navigator.mediaDevices?.getUserMedia) return;
    let stream: MediaStream | null = null;
    let audio: AudioContext | null = null;
    let gone = false;
    void navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then((s) => {
        if (gone) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        audio = new AudioContext();
        const node = audio.createAnalyser();
        node.fftSize = 512;
        audio.createMediaStreamSource(s).connect(node);
        const data = new Uint8Array(node.fftSize);
        read.current = () => {
          node.getByteTimeDomainData(data);
          let sum = 0;
          for (const v of data) sum += ((v - 128) / 128) ** 2;
          return Math.min(1, Math.sqrt(sum / data.length) * 4);
        };
      })
      .catch(() => {});
    return () => {
      gone = true;
      read.current = null;
      stream?.getTracks().forEach((t) => t.stop());
      void audio?.close();
    };
  }, [live]);
  return read;
}

export function useLevels(live: boolean, paused: boolean) {
  const [wave, setWave] = useState(() => ({ levels: Array<number>(BARS).fill(0), phase: 0 }));
  const mic = useMic(live);
  useEffect(() => {
    if (!live) return;
    const timer = setInterval(() => {
      const heard = paused ? 0 : gated(mic.current?.() ?? 0);
      setWave((now) => {
        const last = now.levels.at(-1) ?? 0;
        const next = last + (heard - last) * EASE;
        return { levels: [...now.levels.slice(1), next], phase: now.phase + DRIFT };
      });
    }, STEP);
    return () => clearInterval(timer);
  }, [live, paused, mic]);
  return wave;
}

export function useSeconds(running: boolean, start = 0) {
  const [seconds, setSeconds] = useState(start);
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [running]);
  return [seconds, setSeconds] as const;
}

export function clock(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
