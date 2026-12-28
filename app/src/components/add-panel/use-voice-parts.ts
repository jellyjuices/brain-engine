import { useEffect, useRef, useState, type RefObject } from "react";
import { canRecord, type Recording } from "@/lib/platform/recorder.ts";
import { checkVoiceReady, knownVoiceReady } from "@/lib/sync/voice.ts";
import { useLiveWords } from "./use-live-words.ts";
import { usePlayback } from "./use-playback.ts";

const TICK = 1000;

export function useVoiceReady(on: boolean) {
  const [ready, setReady] = useState(() => on && canRecord() && knownVoiceReady());
  useEffect(() => {
    if (!on || !canRecord()) return;
    let live = true;
    void checkVoiceReady().then((next) => live && setReady(next));
    return () => {
      live = false;
    };
  }, [on]);
  return on && ready;
}

export function useSeconds(running: boolean) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setSeconds((s) => s + 1), TICK);
    return () => clearInterval(timer);
  }, [running]);
  return { seconds, restart: () => setSeconds(0) };
}

export function useRecordingExtras(
  recording: RefObject<Recording | null>,
  state: string,
  showsWords: boolean,
) {
  const [canPlay, setCanPlay] = useState(false);
  const playback = usePlayback(() => recording.current?.sofar?.());
  const words = useLiveWords(recording, showsWords && state === "recording");
  return {
    words,
    canPlay,
    playing: playback.playing,
    play: playback.toggle,
    stopPlaying: playback.stop,
    started: (taken: Recording | null) => setCanPlay(!!taken?.sofar),
  };
}

export function useMounted(recording: RefObject<Recording | null>) {
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      void recording.current?.stop();
      recording.current = null;
    };
  }, [recording]);
  return mounted;
}
