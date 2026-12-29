import clsx from "clsx";
import { useRef, useState } from "react";
import { AddToolbar } from "@/components/add-panel/add-toolbar.tsx";
import { toolPressed } from "@/components/add-panel/tool-pressed.ts";
import { VoiceButton } from "@/components/add-panel/voice-button.tsx";
import { Button } from "@/components/button/button.tsx";
import { pickDate } from "@/components/calendar/pick-date.tsx";
import { useLiveText } from "@/components/live-input/use-live-text.ts";
import { MentionDrawer } from "@/components/mention-suggestions/mention-drawer.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import { useNotes } from "@/hooks/use-notes.ts";
import { namesTyped } from "@/lib/notes/link-names.ts";
import { pickInText } from "@/lib/notes/pick-link.ts";
import { copy } from "@/content/index.ts";
import { IntakeQuestionBody } from "./intake-question-body.tsx";
import { IntakeRecording } from "./intake-recording.tsx";
import { useIntakeVoice } from "./use-intake-voice.ts";
import styles from "./intake.module.css";

export interface IntakeQuestionProps {
  question: string;
  from: string;
  typed: string;
  doing: "skip" | "next" | null;
  busyLabel?: string;
  ending: boolean;
  onEnded: () => void;
  onType: (text: string) => void;
  onSkip: () => void;
  onNext: () => void;
}

export function IntakeQuestion({
  question,
  from,
  typed,
  doing,
  busyLabel = copy.intake.next,
  ending,
  onEnded,
  onType,
  onSkip,
  onNext,
}: IntakeQuestionProps) {
  const box = useRef<HTMLDivElement>(null);
  const notes = useNotes();
  const [names] = useState(() => namesTyped(typed, notes ?? []));
  const [tags, setTags] = useState<string[]>([]);
  const words = useLiveText({
    box,
    from,
    blocks: "note",
    initial: typed,
    names,
    tags,
    inlineTags: true,
    setTags,
    pick: pickInText,
    kinds: null,
    onChange: onType,
  });
  const voice = useIntakeVoice((text) => words.insert({ text }), ending, onEnded);
  const speaking = voice.state !== "rest";

  return (
    <>
      <IntakeQuestionBody question={question} box={box} events={words.events} />
      <footer className={clsx(styles.dock, styles.hasTools)}>
        <AddToolbar
          variant="secondary"
          actions={{ ...words, date: () => words.insertFrom(pickDate) }}
          pressed={toolPressed(words)}
          drawer={
            voice.live ? (
              <IntakeRecording
                seconds={voice.seconds}
                wave={voice.wave}
                working={voice.state === "working"}
              />
            ) : (
              <MentionDrawer mentions={words.mentions} />
            )
          }
          end={<VoiceButton voice={voice} variant="secondary" />}
        />
        <SheetActions inline>
          <Button
            variant="outlined"
            busy={doing === "skip"}
            disabled={doing !== null || speaking}
            onClick={onSkip}
          >
            {copy.intake.skip}
          </Button>
          <Button
            busy={doing === "next"}
            busyLabel={busyLabel}
            disabled={!typed.trim() || doing !== null || speaking}
            onClick={onNext}
          >
            {copy.intake.next}
          </Button>
        </SheetActions>
      </footer>
    </>
  );
}
