import { useEffect, useRef, useState } from "react";
import { startVoice, voiceText } from "@/lib/flows/add/voice-flow.ts";
import { type Recording } from "@/lib/platform/recorder.ts";
import { useLevels, type Heard } from "@/components/voice-recorder/levels.ts";
import { useMounted, useRecordingExtras, useSeconds, useVoiceReady } from "./use-voice-parts.ts";

export type VoiceState = "rest" | "starting" | "recording" | "paused" | "working";

export function isRecording(state: VoiceState) {
  return state === "recording" || state === "paused";
}

function useRecordingWave(paused: boolean) {
  const [reader, setReader] = useState<(() => Heard) | null>(null);
  const wave = useLevels(reader, paused);
  function listen(started: Recording | null) {
    setReader(() => (started ? () => ({ level: started.level(), swing: started.swing() }) : null));
  }
  return { wave, listen };
}

export function useVoice(on: boolean, onText: (text: string) => void, showsWords = true) {
  const ready = useVoiceReady(on);
  const [state, setState] = useState<VoiceState>("rest");
  const time = useSeconds(state === "recording");
  const [audio, setAudio] = useState<Blob | null>(null);
  const [audioSeconds, setAudioSeconds] = useState<number | null>(null);
  const { wave, listen } = useRecordingWave(state === "paused");
  const recording = useRef<Recording | null>(null);
  const extras = useRecordingExtras(recording, state, showsWords);
  const mounted = useMounted(recording);
  const latest = useRef(onText);
  useEffect(() => {
    latest.current = onText;
  });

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
    extras.started(started);
    time.restart();
    listen(started);
    setState(started ? "recording" : "rest");
  }

  async function finish(taken: Recording) {
    recording.current = null;
    extras.stopPlaying();
    listen(null);
    setState("working");
    try {
      const said = await voiceText(taken);
      if (said) {
        setAudio(said.audio);
        setAudioSeconds(time.seconds);
        latest.current(said.text);
      }
    } finally {
      setState("rest");
    }
  }

  function toggle() {
    const taken = recording.current;
    if (state === "rest") void begin();
    else if (isRecording(state) && taken) void finish(taken);
  }

  function pause() {
    const taken = recording.current;
    if (!taken || !isRecording(state)) return;
    const paused = state === "paused";
    if (paused) extras.stopPlaying();
    if (paused) taken.resume();
    else taken.pause();
    setState(paused ? "recording" : "paused");
  }

  return {
    ready,
    live: isRecording(state) || state === "working",
    state,
    seconds: time.seconds,
    toggle,
    pause,
    wave,
    words: extras.words,
    canPlay: extras.canPlay,
    playing: extras.playing,
    play: extras.play,
    audio,
    audioSeconds,
    clearAudio,
  };
}
