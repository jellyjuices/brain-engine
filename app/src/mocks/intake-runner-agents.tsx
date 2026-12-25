import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { RUNNER_WORDS as WORDS } from "./intake-runner-data.ts";
import { OnboardingStep } from "./onboarding-step.tsx";

export interface IntakeRunnerAgentsProps {
  onBack: () => void;
  onSkip?: () => void;
  onClaude: () => void;
  onOther: () => void;
}

export function IntakeRunnerAgents({ onBack, onSkip, onClaude, onOther }: IntakeRunnerAgentsProps) {
  return (
    <OnboardingStep
      question={WORDS.agents}
      hint={WORDS.agentsHint}
      skipLabel={WORDS.skip}
      onClose={onBack}
      onSkip={onSkip}
    >
      <List label={WORDS.agents}>
        <ListRow title={WORDS.claude} sub={WORDS.claudeHint} chevron onClick={onClaude} />
        <ListRow title={WORDS.other} sub={WORDS.otherHint} chevron onClick={onOther} />
      </List>
    </OnboardingStep>
  );
}
