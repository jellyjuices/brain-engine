import {
  ChatCircleDotsIcon,
  CloudIcon,
  GlobeSimpleIcon,
  KeyIcon,
  ShieldCheckIcon,
} from "@/components/icons/phosphor/index.ts";
import { RUNNER_WORDS as WORDS, type Runner } from "./intake-runner-data.ts";
import { OnboardingMoment } from "./onboarding-moment.tsx";
import { OnboardingPoints, type Point } from "./onboarding-points.tsx";

const CHAT_ONLY: Point = { icon: ChatCircleDotsIcon, title: WORDS.chatOnly };

const LINKED: Record<Runner["kind"], Point[]> = {
  local: [{ icon: ShieldCheckIcon, title: WORDS.stays }],
  claude: [{ icon: CloudIcon, title: WORDS.toAnthropic, sub: WORDS.notPrivate }, CHAT_ONLY],
  other: [{ icon: CloudIcon, title: WORDS.toCompany, sub: WORDS.notPrivate }, CHAT_ONLY],
};

const WAITS: Point[] = [
  { icon: GlobeSimpleIcon, title: WORDS.waitsOnline },
  { icon: KeyIcon, title: WORDS.waitsToken },
];

export interface IntakeRunnerDoneProps {
  agent: Runner;
  waits: boolean;
  nextLabel?: string;
  onNext: () => void;
}

export function IntakeRunnerDone({ agent, waits, nextLabel, onNext }: IntakeRunnerDoneProps) {
  return (
    <OnboardingMoment
      title={waits ? WORDS.waits : WORDS.linked(agent.name)}
      text={waits ? WORDS.waitsText : undefined}
      later={WORDS.change}
      nextLabel={nextLabel}
      onNext={onNext}
    >
      <OnboardingPoints label={WORDS.facts} points={waits ? WAITS : LINKED[agent.kind]} />
    </OnboardingMoment>
  );
}
