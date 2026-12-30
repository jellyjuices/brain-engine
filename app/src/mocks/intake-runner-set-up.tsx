import {
  NumberCircleOneIcon,
  NumberCircleThreeIcon,
  NumberCircleTwoIcon,
} from "@/components/icons/phosphor/index.ts";
import { RUNNER_WORDS as WORDS } from "./intake-runner-data.ts";
import { OnboardingPoints, type Point } from "./onboarding-points.tsx";
import { OnboardingStep } from "./onboarding-step.tsx";

const { install, download, start } = WORDS.setUpSteps;

const STEPS: Point[] = [
  { icon: NumberCircleOneIcon, ...install },
  { icon: NumberCircleTwoIcon, ...download },
  { icon: NumberCircleThreeIcon, ...start },
];

export interface IntakeRunnerSetUpProps {
  looking: boolean;
  onBack: () => void;
  onSkip?: () => void;
  onLook: () => void;
}

export function IntakeRunnerSetUp({ looking, onBack, onSkip, onLook }: IntakeRunnerSetUpProps) {
  return (
    <OnboardingStep
      question={WORDS.setUp}
      hint={WORDS.setUpHint}
      onClose={onBack}
      onSkip={onSkip}
      nextLabel={WORDS.setUpNext}
      nextBusy={looking}
      nextBusyLabel={WORDS.looking}
      onNext={onLook}
    >
      <OnboardingPoints label={WORDS.setUp} points={STEPS} />
    </OnboardingStep>
  );
}
