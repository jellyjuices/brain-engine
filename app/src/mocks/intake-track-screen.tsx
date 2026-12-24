import { useState } from "react";
import { CheckCircleIcon, ListChecksIcon } from "@phosphor-icons/react";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { Panel } from "@/components/panel/panel.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { openSheet } from "@/components/sheet/open-sheet.tsx";
import { IntakeAnswer } from "@/screens/intake/intake-answer.tsx";
import intake from "@/screens/intake/intake.module.css";
import { copy } from "@/content/index.ts";
import { QUESTIONS, TRACK_WORDS, type MockStatus } from "./intake-track-data.ts";
import { doneCount, TrackStages } from "./intake-track-stages.tsx";

function TrackRows({ status }: { status: MockStatus }) {
  const name = TRACK_WORDS.track[status.track];
  const covered = status.tracksDone[0];
  const handingOff = covered && (covered === status.track || doneCount(status) === 0);
  const next = status.next ? TRACK_WORDS.nextStage(status.next.name) : TRACK_WORDS.allDone;
  return (
    <>
      {handingOff && (
        <List>
          <ListRow
            icon={CheckCircleIcon}
            title={TRACK_WORDS.covered(TRACK_WORDS.track[covered])}
            sub={TRACK_WORDS.nextTrack(
              TRACK_WORDS.track[covered === status.track ? status.other.track : status.track],
            )}
          />
        </List>
      )}
      <List>
        <ListRow
          icon={ListChecksIcon}
          title={name}
          sub={`${next} · ${TRACK_WORDS.count(doneCount(status), status.stages.length)}`}
          chevron
          onClick={() => void openSheet(name, () => <TrackStages status={status} />)}
        />
      </List>
    </>
  );
}

export function IntakeTrackScreen({ status, empty }: { status: MockStatus; empty: boolean }) {
  const [at, setAt] = useState(0);
  const [answer, setAnswer] = useState("");
  const question = empty ? undefined : QUESTIONS[status.track][at];
  function move() {
    setAt(at + 1);
    setAnswer("");
  }
  return (
    <>
      <PageHeader title={copy.nav.intake} fallback="/add" />
      <TrackRows status={status} />
      {!question && <EmptyState title={copy.intake.noneTitle} body={copy.intake.noneBody} />}
      {question && (
        <>
          <Panel>
            <p className={intake.intakeQuestion}>{question}</p>
          </Panel>
          <IntakeAnswer
            answer={answer}
            doing={null}
            onChange={setAnswer}
            onLater={move}
            onNext={move}
          />
        </>
      )}
    </>
  );
}

export function IntakeAskedScreen() {
  const [answer, setAnswer] = useState("");
  return (
    <>
      <PageHeader title={copy.nav.intake} fallback="/add" />
      <SectionHeader title={copy.line.openFrom(TRACK_WORDS.askedAbout)} />
      <Panel>
        <p className={intake.intakeQuestion}>{TRACK_WORDS.askedQuestion}</p>
      </Panel>
      <IntakeAnswer
        answer={answer}
        doing={null}
        nextBusyLabel={copy.intake.next}
        onChange={setAnswer}
        onLater={() => setAnswer("")}
        onNext={() => setAnswer("")}
      />
    </>
  );
}
