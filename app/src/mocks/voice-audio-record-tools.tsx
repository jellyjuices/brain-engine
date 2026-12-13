import bar from "@/components/add-panel/add-toolbar.module.css";
import { CheckIcon, PauseIcon, RecordIcon } from "@phosphor-icons/react";
import { AddToolbarButton } from "@/components/add-panel/add-toolbar-button.tsx";
import { VOICE_WORDS } from "./voice-audio-data.ts";

export function RecordTools({
  paused,
  onPause,
  onDone,
}: {
  paused: boolean;
  onPause: () => void;
  onDone: () => void;
}) {
  return (
    <div className={bar.addToolbar}>
      <div className={bar.tools} role="toolbar" aria-label={VOICE_WORDS.recording}>
        <AddToolbarButton
          icon={paused ? RecordIcon : PauseIcon}
          label={paused ? VOICE_WORDS.resume : VOICE_WORDS.pause}
          pressed={paused}
          onClick={onPause}
        />
        <div className={bar.end}>
          <AddToolbarButton icon={CheckIcon} label={VOICE_WORDS.done} pressed onClick={onDone} />
        </div>
      </div>
    </div>
  );
}
