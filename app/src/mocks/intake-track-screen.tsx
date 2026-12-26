import { Button } from "@/components/button/button.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { ProgressBar } from "@/components/progress-bar/progress-bar.tsx";
import { copy } from "@/content/index.ts";
import { kindLook } from "@/lib/notes/kinds.ts";
import { IntakeEmpty } from "@/screens/intake/intake-empty.tsx";
import { IntakeMoment } from "@/screens/intake/intake-moment.tsx";
import { IntakeRoom } from "@/screens/intake/intake-room.tsx";
import room from "@/screens/intake/intake.module.css";
import type { MockStart } from "./intake-track-data.ts";
import { IntakeQuestion } from "./intake-track-question.tsx";
import { TRACK_WORDS } from "./intake-track-words.ts";
import { useIntakeTrack } from "./use-intake-track.ts";
import styles from "./intake-track-mock.module.css";

type Session = ReturnType<typeof useIntakeTrack>;

function PhaseProgress({ session }: { session: Session }) {
  const { phase, phaseAt, phases } = session;
  const total = phases.length;
  const label = phase
    ? TRACK_WORDS.phase(phase.name, phaseAt + 1, total)
    : TRACK_WORDS.allPhases(total);
  return (
    <div className={styles.progress}>
      <ProgressBar label={label} done={phaseAt} total={total} />
      {phase && (
        <p key={phase.name} className={room.top}>
          {phase.name}
        </p>
      )}
    </div>
  );
}

function closingTitle({ saved, typed }: Session) {
  if (saved > 0) return TRACK_WORDS.saved(saved);
  return typed.trim() ? TRACK_WORDS.onlyKept : TRACK_WORDS.noneSaved;
}

function Closing({ session }: { session: Session }) {
  const { phase, question, typed } = session;
  return (
    <IntakeMoment
      title={closingTitle(session)}
      line={typed.trim() ? TRACK_WORDS.kept : undefined}
      again={
        phase && question ? { label: TRACK_WORDS.startsHere(phase.name), question } : undefined
      }
    >
      {question && (
        <Button variant="outlined" onClick={session.keepGoing}>
          {TRACK_WORDS.keepGoing}
        </Button>
      )}
      <Button onClick={session.close}>{TRACK_WORDS.close}</Button>
    </IntakeMoment>
  );
}

function Covered({ session }: { session: Session }) {
  const { track, hasOther } = session;
  if (!hasOther)
    return <IntakeMoment title={TRACK_WORDS.coveredBoth} line={TRACK_WORDS.answersSaved} />;
  return (
    <IntakeMoment title={TRACK_WORDS.covered[track]} line={TRACK_WORDS.otherTrack[track]}>
      <Button onClick={session.startOther}>{TRACK_WORDS.startOther[track]}</Button>
    </IntakeMoment>
  );
}

function AddPage({ session }: { session: Session }) {
  const { phase } = session;
  return (
    <>
      <PageHeader title={copy.add.newTitle} wrap />
      <List>
        <ListRow
          {...kindLook("intake")}
          title={copy.nav.intake}
          sub={phase ? TRACK_WORDS.startsAt(phase.name) : TRACK_WORDS.coveredBoth}
          chevron
          onClick={session.open}
        />
      </List>
    </>
  );
}

export function IntakeTrackScreen({ start, empty }: { start: MockStart; empty: boolean }) {
  const session = useIntakeTrack(start);
  const { place, question, typed, moves, phaseAt, phases } = session;
  if (place === "away") return <AddPage session={session} />;
  if (empty)
    return (
      <IntakeRoom light={0} turn={0} onDone={session.close}>
        <IntakeEmpty title={copy.intake.noneTitle} body={copy.intake.noneBody} />
      </IntakeRoom>
    );

  const asking = place === "asking";
  return (
    <IntakeRoom
      light={asking ? phaseAt / phases.length : 0}
      turn={moves}
      top={asking && <PhaseProgress session={session} />}
      onDone={asking ? session.done : undefined}
    >
      {!asking && <Closing session={session} />}
      {asking && !question && <Covered session={session} />}
      {asking && question && (
        <IntakeQuestion
          key={question}
          question={question}
          typed={typed}
          onType={session.type}
          onSkip={session.skip}
          onNext={session.answer}
        />
      )}
    </IntakeRoom>
  );
}
