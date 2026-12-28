import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { copy } from "@/content/index.ts";
import { kindLook } from "@/lib/notes/kinds.ts";
import { IntakeClosing } from "@/screens/intake/intake-closing.tsx";
import { IntakeCovered } from "@/screens/intake/intake-covered.tsx";
import { IntakeEmpty } from "@/screens/intake/intake-empty.tsx";
import { IntakeProgress } from "@/screens/intake/intake-progress.tsx";
import { IntakeRoom } from "@/screens/intake/intake-room.tsx";
import type { MockStart } from "./intake-track-data.ts";
import { IntakeQuestion } from "./intake-track-question.tsx";
import { useIntakeTrack } from "./use-intake-track.ts";

type Session = ReturnType<typeof useIntakeTrack>;

function AddPage({ session }: { session: Session }) {
  const { phase } = session;
  return (
    <>
      <PageHeader title={copy.add.newTitle} wrap />
      <List>
        <ListRow
          {...kindLook("intake")}
          title={copy.nav.intake}
          sub={phase ? copy.intake.startsAt(phase.name) : copy.intake.coveredBoth}
          chevron
          onClick={session.open}
        />
      </List>
    </>
  );
}

export function IntakeTrackScreen({ start, empty }: { start: MockStart; empty: boolean }) {
  const session = useIntakeTrack(start);
  const { place, question, typed, moves, phase, phaseAt, phases } = session;
  if (place === "away") return <AddPage session={session} />;
  if (empty)
    return (
      <IntakeRoom light={0} turn={0} onDone={session.close}>
        <IntakeEmpty title={copy.intake.noneTitle} body={copy.intake.noneBody} />
      </IntakeRoom>
    );

  if (place === "closing")
    return (
      <IntakeRoom turn={moves}>
        <IntakeClosing
          saved={session.saved}
          wordsKept={!!typed.trim()}
          startsAt={phase && question ? { phase: phase.name, question } : undefined}
          onKeepGoing={question ? session.keepGoing : undefined}
          onClose={session.close}
        />
      </IntakeRoom>
    );

  return (
    <IntakeRoom
      light={phaseAt / phases.length}
      turn={moves}
      top={<IntakeProgress phase={phase?.name} at={phaseAt} total={phases.length} />}
      onDone={session.done}
    >
      {question ? (
        <IntakeQuestion
          key={question}
          question={question}
          typed={typed}
          onType={session.type}
          onSkip={session.skip}
          onNext={session.answer}
        />
      ) : (
        <IntakeCovered
          track={session.track}
          hasOther={session.hasOther}
          onStartOther={session.startOther}
        />
      )}
    </IntakeRoom>
  );
}
