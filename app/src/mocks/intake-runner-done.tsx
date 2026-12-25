import { CloudIcon, GearIcon, ShieldCheckIcon } from "@phosphor-icons/react";
import { RUNNER_WORDS as WORDS, type Runner } from "./intake-runner-data.ts";
import { OnboardingMoment } from "./onboarding-moment.tsx";
import { PairingFacts, type PairingFact } from "./pairing-facts.tsx";

interface Done {
  title: (name: string) => string;
  text: string;
  fact?: PairingFact;
}

const CHANGE: PairingFact = { icon: GearIcon, title: WORDS.change, sub: WORDS.changeHint };

const DONE: Record<Runner["kind"], Done> = {
  local: {
    title: WORDS.linked,
    text: WORDS.localDone,
    fact: { icon: ShieldCheckIcon, title: WORDS.private, sub: WORDS.privateHint },
  },
  claude: {
    title: WORDS.linked,
    text: WORDS.claudeDone,
    fact: { icon: CloudIcon, title: WORDS.notPrivate, sub: WORDS.notPrivateHint },
  },
  other: {
    title: WORDS.linked,
    text: WORDS.otherLinked,
    fact: { icon: CloudIcon, title: WORDS.notPrivateOther, sub: WORDS.notPrivateHint },
  },
};

const WAITS: Done = { title: () => WORDS.otherDone, text: WORDS.otherDoneText };

export interface IntakeRunnerDoneProps {
  agent: Runner;
  waits: boolean;
  nextLabel: string;
  onNext: () => void;
}

export function IntakeRunnerDone({ agent, waits, nextLabel, onNext }: IntakeRunnerDoneProps) {
  const { title, text, fact } = waits ? WAITS : DONE[agent.kind];
  return (
    <OnboardingMoment title={title(agent.name)} text={text} nextLabel={nextLabel} onNext={onNext}>
      <PairingFacts label={WORDS.facts} facts={fact ? [fact, CHANGE] : [CHANGE]} />
    </OnboardingMoment>
  );
}
