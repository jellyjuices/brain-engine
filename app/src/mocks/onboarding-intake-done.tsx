import { ChatCircleDotsIcon, PlusIcon, SparkleIcon, TrayIcon } from "@phosphor-icons/react";
import type { Runner } from "./intake-runner-data.ts";
import { OnboardingMoment } from "./onboarding-moment.tsx";
import { OnboardingPoints, type Point } from "./onboarding-points.tsx";
import { ONBOARDING_WORDS as WORDS } from "./onboarding-words.ts";

const LATER: Point = { icon: SparkleIcon, title: WORDS.readLater, sub: WORDS.readLaterHint };
const AGAIN: Point = { icon: PlusIcon, title: WORDS.again, sub: WORDS.againHint };
const IN_CLAUDE: Point = {
  icon: ChatCircleDotsIcon,
  title: WORDS.again,
  sub: WORDS.againClaudeHint,
};

function pointsFor(agent: Runner | null): Point[] {
  if (agent?.kind === "claude") return [IN_CLAUDE];
  if (agent?.kind !== "local") return [LATER, AGAIN];
  return [{ icon: TrayIcon, title: WORDS.inbox, sub: WORDS.inboxHint(agent.name) }, AGAIN];
}

export interface OnboardingIntakeDoneProps {
  agent: Runner | null;
  onNext: () => void;
}

export function OnboardingIntakeDone({ agent, onNext }: OnboardingIntakeDoneProps) {
  return (
    <OnboardingMoment title={WORDS.intakeDone} text={WORDS.answersAt} onNext={onNext}>
      <OnboardingPoints points={pointsFor(agent)} />
    </OnboardingMoment>
  );
}
