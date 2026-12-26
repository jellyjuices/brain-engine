import { useState, type ReactNode } from "react";
import { Button } from "@/components/button/button.tsx";
import { IntakeMoment } from "@/screens/intake/intake-moment.tsx";
import { IntakeRoom } from "@/screens/intake/intake-room.tsx";
import type { MockTrack } from "./intake-track-data.ts";
import { IntakeQuestion } from "./intake-track-question.tsx";
import { ONBOARDING_WORDS as WORDS } from "./onboarding-words.ts";
import { useIntakeTrack } from "./use-intake-track.ts";
import mock from "./intake-track-mock.module.css";
import styles from "./onboarding.module.css";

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
    <div className={styles.room}>
      <IntakeRoom
        light={asks ? phaseAt / phases.length : 0}
        turn={moves}
        top={
          <div className={mock.progress}>
            {rail}
            {asks && phase && <p className={styles.phase}>{phase.name}</p>}
          </div>
        }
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
          <IntakeMoment
            title={saved ? WORDS.saved(saved) : WORDS.noneSaved}
            line={saved ? WORDS.enough : WORDS.noneYet}
          >
            {question && (
              <Button variant="outlined" onClick={keepGoing}>
                {WORDS.keepGoing}
              </Button>
            )}
            <Button onClick={() => onFinish(saved)}>{WORDS.finish}</Button>
          </IntakeMoment>
        )}
      </IntakeRoom>
    </div>
  );
}
