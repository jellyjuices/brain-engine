import { back } from "@/lib/platform/router.ts";
import { IntakeClosing } from "./intake-closing.tsx";
import { IntakeCovered } from "./intake-covered.tsx";
import { IntakeNothing } from "./intake-nothing.tsx";
import { IntakeProgress } from "./intake-progress.tsx";
import { IntakeQuestion } from "./intake-question.tsx";
import { IntakeRoom } from "./intake-room.tsx";
import { useIntakeQueue } from "./use-intake-queue.ts";

function close() {
  back("/add");
}

export function IntakeQueue() {
  const { session, asking, wordsKept, closing, setClosing, end } = useIntakeQueue();
  const { current, covered, progress, startsAt, turn } = session;

  function done() {
    if (current) return end();
    if (covered?.hasOther) session.startOther();
    else if (!session.moves) return close();
    setClosing(true);
  }

  if (closing)
    return (
      <IntakeRoom turn={turn}>
        <IntakeClosing
          saved={session.saved}
          wordsKept={wordsKept}
          startsAt={
            startsAt && { phase: startsAt.phase.name, question: startsAt.question.question }
          }
          onKeepGoing={current && (() => setClosing(false))}
          onClose={close}
        />
      </IntakeRoom>
    );

  return (
    <IntakeRoom
      light={session.light}
      turn={turn}
      top={progress && <IntakeProgress {...progress} />}
      onDone={done}
    >
      {covered && <IntakeCovered {...covered} onStartOther={session.startOther} />}
      {!current && !covered && <IntakeNothing result={session.result} onRetry={session.retry} />}
      {asking && <IntakeQuestion key={asking.question} {...asking} />}
    </IntakeRoom>
  );
}
