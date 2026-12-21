import { useEffect, useRef, type MutableRefObject, type ReactNode, type RefObject } from "react";
import { RecordArea } from "@/components/voice-recorder/record-area.tsx";
import { RecordTools } from "@/components/voice-recorder/record-tools.tsx";
import { AddExpandButton } from "./add-expand-button.tsx";
import { focusAtEnd } from "./focus-end.ts";
import { isRecording, type useVoice, type VoiceState } from "./use-voice.ts";
import { VoiceButton } from "./voice-button.tsx";

export type Speech = ReturnType<typeof useVoice>;

export function recordStep(state: VoiceState) {
  if (isRecording(state) || state === "working") return state;
  return null;
}

export function recordAreaFor(speech: Speech) {
  const step = recordStep(speech.state);
  if (!step) return null;
  return (
    <RecordArea step={step} seconds={speech.seconds} wave={speech.wave} words={speech.words} />
  );
}

export function toolsFor(speech: Speech, bar: ReactNode) {
  if (!isRecording(speech.state)) return bar;
  return (
    <RecordTools
      paused={speech.state === "paused"}
      onPause={speech.pause}
      canPlay={speech.canPlay}
      playing={speech.playing}
      onPlay={speech.play}
    />
  );
}

export function journalEnd(speech: Speech, full: boolean, onToggleFull: () => void) {
  return (
    <>
      <VoiceButton voice={speech} />
      <AddExpandButton full={full} onToggle={onToggleFull} />
    </>
  );
}

export function useVoiceReport(
  speech: Speech,
  box: RefObject<HTMLDivElement | null>,
  onVoice: (step: VoiceState) => void,
  finishVoiceRef: MutableRefObject<() => void>,
) {
  const before = useRef(speech.state);
  useEffect(() => {
    if (before.current === "working" && speech.state === "rest") focusAtEnd(box.current);
    before.current = speech.state;
  }, [speech.state, box]);
  useEffect(() => {
    finishVoiceRef.current = speech.toggle;
  });
  useEffect(() => {
    onVoice(speech.state);
    return () => onVoice("rest");
  }, [speech.state, onVoice]);
}
