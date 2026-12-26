import { useState } from "react";
import { Button } from "@/components/button/button.tsx";
import { List } from "@/components/list/list.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { TimelineEntry } from "@/components/timeline-entry/timeline-entry.tsx";
import { copy } from "@/content/index.ts";
import { niceDate } from "@/lib/notes/model.ts";
import { IntakeMoment } from "@/screens/intake/intake-moment.tsx";
import { IntakeRoom } from "@/screens/intake/intake-room.tsx";
import room from "@/screens/intake/intake.module.css";
import { ASKED } from "./intake-track-data.ts";
import { IntakeQuestion } from "./intake-track-question.tsx";
import { TRACK_WORDS } from "./intake-track-words.ts";

type Place = "asking" | "closing" | "saved" | "away";

const ASKED_ON = "2026-12-18";

function SubjectPage({ open, onOpen }: { open: boolean; onOpen: () => void }) {
  return (
    <>
      <PageHeader title={ASKED.about} />
      <SectionHeader title={copy.line.openQuestions} count={open ? 1 : 0} />
      {open && (
        <List variant="plain">
          <TimelineEntry
            date={ASKED_ON}
            dateLabel={niceDate(ASKED_ON)}
            kind={copy.line.openKind}
            text={ASKED.question}
            onOpen={onOpen}
          />
        </List>
      )}
    </>
  );
}

export function IntakeAskedScreen() {
  const [place, setPlace] = useState<Place>("asking");
  const [typed, setTyped] = useState("");
  const [open, setOpen] = useState(true);

  if (place === "away") return <SubjectPage open={open} onOpen={() => setPlace("asking")} />;

  function leave() {
    setPlace("away");
  }

  function answer() {
    setOpen(false);
    setPlace("saved");
  }

  return (
    <IntakeRoom
      light={place === "asking" ? 0.4 : 0}
      turn={0}
      top={place === "asking" && <p className={room.top}>{copy.line.openFrom(ASKED.about)}</p>}
      onDone={place === "asking" ? () => setPlace("closing") : undefined}
    >
      {place === "asking" && (
        <IntakeQuestion
          question={ASKED.question}
          typed={typed}
          onType={setTyped}
          onSkip={leave}
          onNext={answer}
        />
      )}
      {place === "closing" && (
        <IntakeMoment
          title={TRACK_WORDS.askedOpen(ASKED.about)}
          line={typed.trim() ? TRACK_WORDS.kept : undefined}
        >
          <Button variant="outlined" onClick={() => setPlace("asking")}>
            {TRACK_WORDS.keepGoing}
          </Button>
          <Button onClick={leave}>{TRACK_WORDS.goTo(ASKED.about)}</Button>
        </IntakeMoment>
      )}
      {place === "saved" && (
        <IntakeMoment title={TRACK_WORDS.askedSaved(ASKED.about)}>
          <Button onClick={leave}>{TRACK_WORDS.goTo(ASKED.about)}</Button>
        </IntakeMoment>
      )}
    </IntakeRoom>
  );
}
