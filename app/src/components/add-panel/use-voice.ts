import { useEffect, useRef, useState } from "react";
import { startVoice, voiceText } from "@/flows/voice-flow.ts";
import { canRecord, type Recording } from "@/lib/platform/recorder.ts";
import { checkVoiceReady, knownVoiceReady } from "@/lib/sync/voice.ts";
import { useLevels, type Heard } from "@/components/voice-recorder/levels.ts";

export type VoiceState = "rest" | "starting" | "recording" | "paused" | "working";

const TICK = 1000;

export function useVoice(on: boolean, onText: (text: string) => void) {
  const [ready, setReady] = useState(() => on && canRecord() && knownVoiceReady());
  const [state, setState] = useState<VoiceState>("rest");
  const [seconds, setSeconds] = useState(0);
  const [reader, setReader] = useState<(() => Heard) | null>(null);
  const [audio, setAudio] = useState<Blob | null>(null);
  const [audioSeconds, setAudioSeconds] = useState<number | null>(null);
  const wave = useLevels(reader, state === "paused");
  const recording = useRef<Recording | null>(null);
  const mounted = useRef(false);
  const latest = useRef(onText);
  useEffect(() => {
    latest.current = onText;
  });

  useEffect(() => {
    if (!on || !canRecord()) return;
    let live = true;
    void checkVoiceReady().then((next) => live && setReady(next));
    return () => {
      live = false;
    };
  }, [on]);

  useEffect(() => {
    if (state !== "recording") return;
    const timer = setInterval(() => setSeconds((s) => s + 1), TICK);
    return () => clearInterval(timer);
  }, [state]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      void recording.current?.stop();
      recording.current = null;
    };
  }, []);

  function clearAudio() {
    setAudio(null);
    setAudioSeconds(null);
  }

  async function begin() {
    setState("starting");
    clearAudio();
    const started = await startVoice();
    if (!mounted.current) return void started?.stop();
    recording.current = started;
    setSeconds(0);
    if (started) setReader(() => () => ({ level: started.level(), swing: started.swing() }));
    setState(started ? "recording" : "rest");
  }

  async function finish(taken: Recording) {
    recording.current = null;
    setReader(null);
    setState("working");
    try {
      const said = await voiceText(taken);
      if (said) {
        setAudio(said.audio);
        setAudioSeconds(seconds);
        latest.current(said.text);
      }
    } finally {
      setState("rest");
    }
  }

  function toggle() {
    const taken = recording.current;
    if (state === "rest") void begin();
    else if ((state === "recording" || state === "paused") && taken) void finish(taken);
  }

  function pause() {
    const taken = recording.current;
    if (!taken) return;
    if (state === "recording") {
      taken.pause();
      setState("paused");
    } else if (state === "paused") {
      taken.resume();
      setState("recording");
    }
  }

  return {
    ready: on && ready,
    live: state === "recording" || state === "paused" || state === "working",
    state,
    seconds,
    toggle,
    pause,
    wave,
    audio,
    audioSeconds,
    clearAudio,
  };
}
