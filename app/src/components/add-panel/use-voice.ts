import { useEffect, useRef, useState } from "react";
import { startVoice, voiceText } from "@/flows/voice-flow.ts";
import { canRecord, type Recording } from "@/lib/platform/recorder.ts";
import { checkVoiceReady, knownVoiceReady } from "@/lib/sync/voice.ts";

export type VoiceState = "rest" | "starting" | "recording" | "working";

const TICK = 1000;

export function useVoice(on: boolean, onText: (text: string) => void) {
  const [ready, setReady] = useState(() => on && canRecord() && knownVoiceReady());
  const [state, setState] = useState<VoiceState>("rest");
  const [seconds, setSeconds] = useState(0);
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

  async function begin() {
    setState("starting");
    const started = await startVoice();
    if (!mounted.current) return void started?.stop();
    recording.current = started;
    setSeconds(0);
    setState(recording.current ? "recording" : "rest");
  }

  async function finish(taken: Recording) {
    recording.current = null;
    setState("working");
    try {
      const text = await voiceText(taken);
      if (text) latest.current(text);
    } finally {
      setState("rest");
    }
  }

  function toggle() {
    if (state === "rest") void begin();
    else if (state === "recording" && recording.current) void finish(recording.current);
  }

  return {
    ready: on && ready,
    live: state === "recording" || state === "working",
    state,
    seconds,
    toggle,
  };
}
