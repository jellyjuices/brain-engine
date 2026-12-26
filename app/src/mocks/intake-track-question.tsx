import clsx from "clsx";
import { useEffect, useRef, useState } from "react";
import { AddInput } from "@/components/add-input/add-input.tsx";
import { AddToolbar } from "@/components/add-panel/add-toolbar.tsx";
import { Button } from "@/components/button/button.tsx";
import { MentionDrawer } from "@/components/mention-suggestions/mention-drawer.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import { copy } from "@/content/index.ts";
import { RecordingLine, SpeakButton, useSampleVoice } from "./intake-track-voice.tsx";
import { TRACK_WORDS } from "./intake-track-words.ts";
import { useMockBox } from "./use-mock-box.ts";
import styles from "./intake-track-room.module.css";

const LONG_QUESTION = 110;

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
  const heading = useRef<HTMLHeadingElement>(null);
  const [tags, setTags] = useState<string[]>([]);
  const { box, words, actions, pressed } = useMockBox({
    initial: typed,
    tags,
    onTags: setTags,
    onText: onType,
  });
  const voice = useSampleVoice(() => words.insert({ text: TRACK_WORDS.said }));

  useEffect(() => heading.current?.focus({ preventScroll: true }), []);

  return (
    <>
      <div className={styles.body}>
        <h1
          ref={heading}
          tabIndex={-1}
          className={clsx(styles.question, question.length > LONG_QUESTION && styles.isLong)}
        >
          {question}
        </h1>
        <div className={styles.answer}>
          <AddInput
            ref={box}
            variant="secondary"
            words={{ label: copy.intake.answer, hint: copy.intake.answerPlaceholder }}
            {...words.events}
          />
        </div>
      </div>
      <footer className={clsx(styles.dock, styles.hasTools)}>
        <AddToolbar
          variant="secondary"
          actions={actions}
          pressed={pressed}
          drawer={
            voice.recording ? (
              <RecordingLine seconds={voice.seconds} wave={voice.wave} />
            ) : (
              <MentionDrawer mentions={words.mentions} />
            )
          }
          end={<SpeakButton recording={voice.recording} onClick={voice.toggle} />}
        />
        <SheetActions inline>
          <Button variant="outlined" disabled={voice.recording} onClick={onSkip}>
            {copy.intake.later}
          </Button>
          <Button disabled={!typed.trim() || voice.recording} onClick={onNext}>
            {copy.intake.next}
          </Button>
        </SheetActions>
      </footer>
    </>
  );
}
