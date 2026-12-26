import clsx from "clsx";
import { useEffect, useRef, useState } from "react";
import { AddInput } from "@/components/add-input/add-input.tsx";
import { AddToolbar } from "@/components/add-panel/add-toolbar.tsx";
import { toolPressed } from "@/components/add-panel/tool-pressed.ts";
import { Button } from "@/components/button/button.tsx";
import { pickDate } from "@/components/calendar/pick-date.tsx";
import { useLiveText } from "@/components/live-input/use-live-text.ts";
import { MentionDrawer } from "@/components/mention-suggestions/mention-drawer.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import { useNotes } from "@/hooks/use-notes.ts";
import { namesTyped } from "@/lib/notes/link-names.ts";
import type { Picked } from "@/lib/notes/live-marks.ts";
import type { Suggestion } from "@/lib/notes/mention.ts";
import { pickLink } from "@/lib/notes/pick-link.ts";
import { copy } from "@/content/index.ts";
import styles from "./intake.module.css";

const LONG_QUESTION = 110;

function pickInText(picked: Suggestion, names: Picked) {
  return picked.kind === "tag" ? `#${picked.value}` : pickLink(picked, names);
}

export function IntakeQuestion({
  question,
  from,
  typed,
  doing,
  busyLabel = copy.intake.next,
  onType,
  onSkip,
  onNext,
}: {
  question: string;
  from: string;
  typed: string;
  doing: "skip" | "next" | null;
  busyLabel?: string;
  onType: (text: string) => void;
  onSkip: () => void;
  onNext: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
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
          actions={{ ...words, date: () => words.insertFrom(pickDate) }}
          pressed={toolPressed(words)}
          drawer={<MentionDrawer mentions={words.mentions} />}
        />
        <SheetActions inline>
          <Button
            variant="outlined"
            busy={doing === "skip"}
            disabled={doing !== null}
            onClick={onSkip}
          >
            {copy.intake.skip}
          </Button>
          <Button
            busy={doing === "next"}
            busyLabel={busyLabel}
            disabled={!typed.trim() || doing !== null}
            onClick={onNext}
          >
            {copy.intake.next}
          </Button>
        </SheetActions>
      </footer>
    </>
  );
}
