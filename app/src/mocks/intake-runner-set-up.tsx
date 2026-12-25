import {
  NumberCircleOneIcon,
  NumberCircleThreeIcon,
  NumberCircleTwoIcon,
} from "@phosphor-icons/react";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { RUNNER_WORDS as WORDS } from "./intake-runner-data.ts";
import { OnboardingStep } from "./onboarding-step.tsx";

const NUMBERS = [NumberCircleOneIcon, NumberCircleTwoIcon, NumberCircleThreeIcon];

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
      skipLabel={WORDS.skip}
      onClose={onBack}
      onSkip={onSkip}
      nextLabel={WORDS.setUpNext}
      nextBusy={looking}
      nextBusyLabel={WORDS.looking}
      onNext={onLook}
    >
      <List variant="plain" label={WORDS.setUp}>
        {WORDS.setUpSteps.map(({ title, sub }, at) => (
          <ListRow key={title} icon={NUMBERS[at]} title={title} sub={sub} />
        ))}
      </List>
    </OnboardingStep>
  );
}
