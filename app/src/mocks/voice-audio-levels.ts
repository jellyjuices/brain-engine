import { useCallback, useEffect, useRef, useState } from "react";
import { useLevels, type Heard } from "@/components/voice-recorder/levels.ts";

const GAIN = 9;
const SWING_GAIN = 4;
const SILENT: Heard = { level: 0, swing: 0 };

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

export function useMicWave(live: boolean, paused: boolean) {
  const mic = useMic(live);
  const read = useCallback(() => mic.current?.() ?? SILENT, [mic]);
  return useLevels(live ? read : null, paused);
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
