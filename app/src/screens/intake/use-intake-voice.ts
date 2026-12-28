import { useEffect } from "react";
import { isRecording, useVoice } from "@/components/add-panel/use-voice.ts";

export function useIntakeVoice(
  onText: (text: string) => void,
  ending: boolean,
  onEnded: () => void,
) {
  const voice = useVoice(true, onText, false);

  useEffect(() => {
    if (!ending) return;
    if (isRecording(voice.state)) voice.toggle();
    else if (voice.state === "rest") onEnded();
  });

  return voice;
}
