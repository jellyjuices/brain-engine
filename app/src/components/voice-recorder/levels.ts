import { useEffect, useState } from "react";

const STEP = 40;
const GATE = 0.05;
const EASE = 0.5;
const PEAKS = 96;
const SLIDE = 0.25;

export type Heard = { level: number; swing: number };
type Peak = { height: number };
export type Wave = { level: number; peaks: Peak[]; offset: number };

function gated(level: number) {
  return level < GATE ? 0 : (level - GATE) / (1 - GATE);
}

function flat(): Peak[] {
  return Array.from({ length: PEAKS + 1 }, () => ({ height: 0 }));
}

function peakFrom(swing: number): Peak {
  return { height: gated(Math.abs(swing)) };
}

export function useLevels(read: (() => Heard) | null, paused: boolean): Wave {
  const [wave, setWave] = useState<Wave>(() => ({ level: 0, peaks: flat(), offset: 0 }));
  useEffect(() => {
    if (!read || paused) return;
    const timer = setInterval(() => {
      const heard = read();
      setWave((now) => {
        const level = now.level + (gated(heard.level) - now.level) * EASE;
        const offset = now.offset + SLIDE;
        if (offset < 1) return { ...now, level, offset };
        const peaks = [peakFrom(heard.swing), ...now.peaks.slice(0, PEAKS)];
        return { level, peaks, offset: offset - 1 };
      });
    }, STEP);
    return () => clearInterval(timer);
  }, [read, paused]);
  return wave;
}

export function stillWave(level: number, count = PEAKS + 1): Wave {
  const peaks = Array.from({ length: count }, (_, i) => ({
    height: level * (0.15 + 0.85 * Math.abs(Math.sin(i * 1.9) * Math.sin(i * 0.23))),
  }));
  return { level, peaks, offset: 0 };
}

export function clock(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
