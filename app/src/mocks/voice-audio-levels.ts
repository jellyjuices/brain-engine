import { useEffect, useRef, useState } from "react";

const BARS = 48;
const STEP = 80;

function fake(t: number) {
  const talk = Math.sin(t / 900) > -0.4 ? 1 : 0.15;
  return Math.min(1, talk * (0.25 + Math.abs(Math.sin(t / 130)) * 0.5 + Math.random() * 0.3));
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
  const [levels, setLevels] = useState<number[]>(() => Array(BARS).fill(0.04));
  const mic = useMic(live);
  useEffect(() => {
    if (!live || paused) return;
    const timer = setInterval(() => {
      const level = mic.current?.() ?? fake(Date.now());
      setLevels((now) => [...now.slice(1), Math.max(0.04, level)]);
    }, STEP);
    return () => clearInterval(timer);
  }, [live, paused, mic]);
  return levels;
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
