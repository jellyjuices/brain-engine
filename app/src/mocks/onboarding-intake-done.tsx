import { PlusIcon } from "@phosphor-icons/react";
import type { Runner } from "./intake-runner-data.ts";
import { OnboardingMoment } from "./onboarding-moment.tsx";
import { ONBOARDING_WORDS as WORDS } from "./onboarding-words.ts";
import { PairingFacts } from "./pairing-facts.tsx";

function whatNow(agent: Runner | null): string {
  if (agent?.kind === "local") return WORDS.intakeDone.local(agent.name);
  return agent?.kind === "claude" ? WORDS.intakeDone.claude : WORDS.intakeDone.none;
}

export interface OnboardingIntakeDoneProps {
  agent: Runner | null;
  answers: number;
  nextLabel: string;
  onNext: () => void;
}

export function OnboardingIntakeDone(props: OnboardingIntakeDoneProps) {
  const { agent, answers, nextLabel, onNext } = props;
  return (
    <OnboardingMoment
      title={WORDS.saved(answers)}
      text={whatNow(agent)}
      nextLabel={nextLabel}
      onNext={onNext}
    >
      {agent?.kind !== "claude" && (
        <PairingFacts
          label={WORDS.facts}
          facts={[{ icon: PlusIcon, title: WORDS.again, sub: WORDS.againHint }]}
        />
      )}
    </OnboardingMoment>
  );
}
