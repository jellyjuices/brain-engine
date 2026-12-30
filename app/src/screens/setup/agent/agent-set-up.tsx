import {
  NumberCircleOneIcon,
  NumberCircleThreeIcon,
  NumberCircleTwoIcon,
} from "@/components/icons/phosphor/index.ts";
import { copy } from "@/content/index.ts";
import { SetupPoints, type SetupPoint } from "../setup-points.tsx";
import { SetupStep } from "../setup-step.tsx";

const words = copy.setup.agent;
const { install, download, start } = words.setUpSteps;

const STEPS: SetupPoint[] = [
  { icon: NumberCircleOneIcon, ...install },
  { icon: NumberCircleTwoIcon, ...download },
  { icon: NumberCircleThreeIcon, ...start },
];

export interface AgentSetUpProps {
  looking: boolean;
  onBack: () => void;
  onSkip?: () => void;
  onLook: () => void;
}

export function AgentSetUp({ looking, onBack, onSkip, onLook }: AgentSetUpProps) {
  return (
    <SetupStep
      question={words.setUp}
      hint={words.setUpHint}
      onClose={onBack}
      onSkip={onSkip}
      nextLabel={words.setUpNext}
      nextBusy={looking}
      nextBusyLabel={words.looking}
      onNext={onLook}
    >
      <SetupPoints label={words.setUp} points={STEPS} />
    </SetupStep>
  );
}
