import { MicrophoneIcon, StopIcon } from "@/components/icons/phosphor/index.ts";
import { ToolbarButton } from "@/components/toolbar/toolbar-button.tsx";
import { AddToolbarButton } from "./add-toolbar-button.tsx";
import type { useVoice } from "./use-voice.ts";
import { copy } from "@/content/index.ts";

export function VoiceButton({
  voice,
  variant = "primary",
}: {
  voice: ReturnType<typeof useVoice>;
  variant?: "primary" | "secondary";
}) {
  if (!voice.ready) return null;
  const recording = voice.state === "recording";
  const Tool = variant === "primary" ? AddToolbarButton : ToolbarButton;
  return (
    <Tool
      icon={recording ? StopIcon : MicrophoneIcon}
      label={recording ? copy.voice.stop : copy.voice.speak}
      pressed={voice.state !== "rest"}
      onClick={voice.toggle}
    />
  );
}
