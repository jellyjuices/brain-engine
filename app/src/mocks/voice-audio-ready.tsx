import bar from "@/components/add-panel/add-toolbar.module.css";
import chip from "@/components/add-panel/date-chip.module.css";
import input from "@/components/add-input/add-input.module.css";
import clsx from "clsx";
import {
  AtIcon,
  CalendarDotsIcon,
  HashIcon,
  ListBulletsIcon,
  MicrophoneIcon,
  PauseIcon,
  PlayIcon,
  TextBIcon,
  TextItalicIcon,
} from "@phosphor-icons/react";
import { AddToolbarButton } from "@/components/add-panel/add-toolbar-button.tsx";
import { Chip } from "@/components/chip/chip.tsx";
import { copy } from "@/content/index.ts";
import { SPOKEN, VOICE_WORDS } from "./voice-audio-data.ts";
import { clock } from "@/components/voice-recorder/levels.ts";
import { useSeconds } from "./voice-audio-levels.ts";
import { useState } from "react";

const TOOLS = [
  { icon: TextBIcon, label: copy.add.bold },
  { icon: TextItalicIcon, label: copy.add.italic },
  { icon: ListBulletsIcon, label: copy.add.list },
  { icon: HashIcon, label: copy.common.tag },
  { icon: CalendarDotsIcon, label: copy.notes.insertDate },
  { icon: AtIcon, label: copy.add.mention },
];

export function ReadyText() {
  return (
    <div
      className={clsx(input.addInput, input.addInputJournal)}
      contentEditable
      suppressContentEditableWarning
      role="textbox"
      aria-multiline="true"
      aria-label={copy.voice.listening}
    >
      {SPOKEN.text}
    </div>
  );
}

export function ReadyBar({ seconds, onRemove }: { seconds: number | null; onRemove: () => void }) {
  const [playing, setPlaying] = useState(false);
  const [at] = useSeconds(playing);
  return (
    <div className={bar.addToolbar}>
      {seconds !== null && (
        <div className={chip.dateChip}>
          <Chip
            variant="accent"
            icon={playing ? PauseIcon : PlayIcon}
            label={clock(playing ? Math.max(0, seconds - at) : seconds)}
            ariaLabel={playing ? VOICE_WORDS.stop : VOICE_WORDS.play}
            onClick={() => setPlaying((p) => !p)}
            onRemove={onRemove}
            removeLabel={VOICE_WORDS.removeAudio}
          />
        </div>
      )}
      <div className={bar.tools} role="toolbar" aria-label={copy.add.format}>
        {TOOLS.map((tool) => (
          <AddToolbarButton
            key={tool.label}
            icon={tool.icon}
            label={tool.label}
            onClick={() => {}}
          />
        ))}
        <div className={bar.end}>
          <AddToolbarButton icon={MicrophoneIcon} label={copy.voice.speak} onClick={() => {}} />
        </div>
      </div>
    </div>
  );
}
