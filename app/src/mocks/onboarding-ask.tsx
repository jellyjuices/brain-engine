import { useState, type ReactNode } from "react";
import { IntakeStop } from "@/screens/setup/intake/intake-stop.tsx";
import { SetupRoom } from "@/screens/setup/intake/setup-room.tsx";
import type { MockTrack } from "./intake-track-data.ts";
import { IntakeQuestion } from "./intake-track-question.tsx";
import { useIntakeTrack } from "./use-intake-track.ts";

const ENOUGH = 3;

export interface OnboardingAskProps {
  track: MockTrack;
  rail: ReactNode;
  onFinish: (answers: number) => void;
}

export function OnboardingAsk({ track, rail, onFinish }: OnboardingAskProps) {
  const session = useIntakeTrack({ track, phase: 0, covered: [] });
  const [goesOn, setGoesOn] = useState(false);
  const { saved, question, phase, phaseAt, phases, moves } = session;
  const pauses = session.place !== "asking" || (saved === ENOUGH && !goesOn);
  const asks = !pauses && !!question;

  function keepGoing() {
    if (saved === ENOUGH) setGoesOn(true);
    session.keepGoing();
  }

  return (
    <SetupRoom
      rail={rail}
      phase={asks ? phase?.name : undefined}
      light={asks ? phaseAt / phases.length : 0}
      turn={moves}
      onDone={asks ? session.done : undefined}
    >
      {asks ? (
        <IntakeQuestion
          key={question}
          question={question}
          typed={session.typed}
          onType={session.type}
          onSkip={session.skip}
          onNext={session.answer}
        />
      ) : (
        <IntakeStop
          answers={saved}
          onKeepGoing={question ? keepGoing : undefined}
          onFinish={() => onFinish(saved)}
        />
      )}
    </SetupRoom>
  );
}
