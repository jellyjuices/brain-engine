import clsx from "clsx";
import { useState } from "react";
import { AddToolbar } from "@/components/add-panel/add-toolbar.tsx";
import { Button } from "@/components/button/button.tsx";
import { MentionDrawer } from "@/components/mention-suggestions/mention-drawer.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import { copy } from "@/content/index.ts";
import { IntakeQuestionBody } from "@/screens/intake/intake-question-body.tsx";
import styles from "@/screens/intake/intake.module.css";
import { IntakeRecording } from "@/screens/intake/intake-recording.tsx";
import { SpeakButton, useSampleVoice } from "./intake-track-voice.tsx";
import { TRACK_WORDS } from "./intake-track-words.ts";
import { useMockBox } from "./use-mock-box.ts";

export function IntakeQuestion({
  question,
  typed,
  onType,
  onSkip,
  onNext,
}: {
  question: string;
  typed: string;
  onType: (text: string) => void;
  onSkip: () => void;
  onNext: () => void;
}) {
  const [tags, setTags] = useState<string[]>([]);
  const { box, words, actions, pressed } = useMockBox({
    initial: typed,
    tags,
    onTags: setTags,
    onText: onType,
  });
  const voice = useSampleVoice(() => words.insert({ text: TRACK_WORDS.said }));

  return (
    <>
      <IntakeQuestionBody question={question} box={box} events={words.events} />
      <footer className={clsx(styles.dock, styles.hasTools)}>
        <AddToolbar
          variant="secondary"
          actions={actions}
          pressed={pressed}
          drawer={
            voice.recording ? (
              <IntakeRecording seconds={voice.seconds} wave={voice.wave} working={false} />
            ) : (
              <MentionDrawer mentions={words.mentions} />
            )
          }
          end={<SpeakButton recording={voice.recording} onClick={voice.toggle} />}
        />
        <SheetActions inline>
          <Button variant="outlined" disabled={voice.recording} onClick={onSkip}>
            {copy.intake.skip}
          </Button>
          <Button disabled={!typed.trim() || voice.recording} onClick={onNext}>
            {copy.intake.next}
          </Button>
        </SheetActions>
      </footer>
    </>
  );
}
