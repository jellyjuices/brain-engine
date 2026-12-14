import { useEffect, useRef, useState } from "react";

const STEP = 40;
const GATE = 0.05;
const EASE = 0.5;
const GAIN = 9;
const SWING_GAIN = 4;

function gated(level: number) {
  return level < GATE ? 0 : (level - GATE) / (1 - GATE);
}

type Heard = { level: number; swing: number };

function useMic(live: boolean) {
  const read = useRef<(() => Heard) | null>(null);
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
          let swing = 0;
          for (const v of data) {
            const s = (v - 128) / 128;
            sum += s ** 2;
            if (Math.abs(s) > Math.abs(swing)) swing = s;
          }
          return {
            level: Math.min(1, Math.sqrt(sum / data.length) * GAIN),
            swing: Math.max(-1, Math.min(1, swing * SWING_GAIN)),
          };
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

export type Peak = { height: number; up: boolean };
export type Wave = { level: number; peaks: Peak[]; offset: number };

export const PEAKS = 28;
const SLIDE = 0.25;

function flat(): Peak[] {
  return Array.from({ length: PEAKS + 1 }, (_, i) => ({ height: 0, up: i % 2 === 0 }));
}

function peakFrom(swing: number): Peak {
  return { height: gated(Math.abs(swing)), up: swing > 0 };
}

export function useLevels(live: boolean, paused: boolean) {
  const [wave, setWave] = useState<Wave>(() => ({ level: 0, peaks: flat(), offset: 0 }));
  const mic = useMic(live);
  useEffect(() => {
    if (!live || paused) return;
    const timer = setInterval(() => {
      const heard = mic.current?.() ?? { level: 0, swing: 0 };
      setWave((now) => {
        const level = now.level + (gated(heard.level) - now.level) * EASE;
        const offset = now.offset + SLIDE;
        if (offset < 1) return { ...now, level, offset };
        const peaks = [peakFrom(heard.swing), ...now.peaks.slice(0, PEAKS)];
        return { level, peaks, offset: offset - 1 };
      });
    }, STEP);
    return () => clearInterval(timer);
  }, [live, paused, mic]);
  return wave;
}

export function stillWave(level: number): Wave {
  const peaks = Array.from({ length: PEAKS + 1 }, (_, i) => ({
    height: level * (0.3 + 0.7 * Math.abs(Math.sin(i * 1.9))),
    up: Math.sin(i * 2.7) > -0.2,
  }));
  return { level, peaks, offset: 0 };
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
