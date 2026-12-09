import { MicrophoneIcon, StopIcon } from "@phosphor-icons/react";
import { AddToolbarButton } from "./add-toolbar-button.tsx";
import type { useVoice } from "./use-voice.ts";
import { copy } from "@/content/index.ts";

export function VoiceButton({ voice }: { voice: ReturnType<typeof useVoice> }) {
  if (!voice.ready) return null;
  const recording = voice.state === "recording";
  return (
    <AddToolbarButton
      icon={recording ? StopIcon : MicrophoneIcon}
      label={recording ? copy.voice.stop : copy.voice.speak}
      pressed={voice.state !== "rest"}
      onClick={voice.toggle}
    />
  );
}
