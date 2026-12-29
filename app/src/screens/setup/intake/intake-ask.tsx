import type { ReactNode } from "react";
import { markSetupAnswer } from "@/lib/flows/setup/setup-intake-flow.ts";
import { IntakeNothing } from "@/screens/intake/intake-nothing.tsx";
import { IntakeQuestion } from "@/screens/intake/intake-question.tsx";
import { useIntakeQueue } from "@/screens/intake/use-intake-queue.ts";
import type { SetupIntakeState } from "../use-setup-intake.ts";
import { IntakeStop } from "./intake-stop.tsx";
import { SetupRoom } from "./setup-room.tsx";

const ENOUGH = 3;

export interface IntakeAskProps {
  intake: SetupIntakeState;
  rail: ReactNode;
  onFinish: () => void;
}

export function IntakeAsk({ intake, rail, onFinish }: IntakeAskProps) {
  const answers = intake.saved.length;
  const queue = useIntakeQueue(intake, (question, state) =>
    markSetupAnswer(question, state === "saved"),
  );
  const { session, asking } = queue;
  const { current, covered } = session;
  const isEnough = answers >= ENOUGH && !intake.goesOn;
  const isOver = !current && (!!covered || answers > 0);
  const stops = queue.closing || isEnough || isOver;
  const asks = !stops && !!current;

  function keepGoing() {
    if (isEnough) intake.goOn();
    queue.setClosing(false);
  }

  return (
    <SetupRoom
      rail={rail}
      phase={asks ? session.progress?.phase : undefined}
      light={asks ? session.light : 0}
      turn={session.turn}
      onDone={stops ? undefined : current ? queue.end : onFinish}
    >
      {stops && (
        <IntakeStop
          answers={answers}
          wordsKept={queue.wordsKept}
          onKeepGoing={current && keepGoing}
          onFinish={onFinish}
        />
      )}
      {!stops && !current && <IntakeNothing result={session.result} onRetry={session.retry} />}
      {!stops && asking && <IntakeQuestion key={asking.question} {...asking} />}
    </SetupRoom>
  );
}
