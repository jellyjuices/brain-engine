import { DevicesIcon, HouseLineIcon, SparkleIcon } from "@phosphor-icons/react";
import { ONLINE_WORDS } from "./go-online-data.ts";
import { OnboardingMoment } from "./onboarding-moment.tsx";
import { PairingFacts, type PairingFact } from "./pairing-facts.tsx";

const words = ONLINE_WORDS.done;

const FACTS: PairingFact[] = [
  { icon: DevicesIcon, title: words.more, sub: words.moreHint },
  { icon: HouseLineIcon, title: words.keepOn, sub: words.keepOnHint },
];

const AGENT_FACT: PairingFact = { icon: SparkleIcon, title: words.agent, sub: words.agentHint };

export interface GoOnlineDoneProps {
  host: string;
  device: string | null;
  linksAgent?: boolean;
  nextLabel: string;
  onNext: () => void;
}

export function GoOnlineDone({ host, device, linksAgent, nextLabel, onNext }: GoOnlineDoneProps) {
  return (
    <OnboardingMoment
      title={device ? words.device(device) : words.noDevice}
      text={words.text(host)}
      nextLabel={nextLabel}
      onNext={onNext}
    >
      <PairingFacts label={words.facts} facts={linksAgent ? [AGENT_FACT, ...FACTS] : FACTS} />
    </OnboardingMoment>
  );
}
