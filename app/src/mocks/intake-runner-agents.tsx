import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { RUNNER_WORDS as WORDS } from "./intake-runner-data.ts";
import { OnboardingStep } from "./onboarding-step.tsx";

export interface IntakeRunnerAgentsProps {
  online: boolean;
  onBack: () => void;
  onSkip?: () => void;
  onClaude: () => void;
  onOther: () => void;
}

export function IntakeRunnerAgents(props: IntakeRunnerAgentsProps) {
  const { online, onBack, onSkip, onClaude, onOther } = props;
  return (
    <OnboardingStep
      question={WORDS.agents}
      hint={WORDS.agentsHint}
      onClose={onBack}
      onSkip={onSkip}
    >
      <List label={WORDS.agents}>
        <ListRow title={WORDS.claude} sub={WORDS.claudeHint} chevron onClick={onClaude} />
        <ListRow
          title={WORDS.other}
          sub={online ? WORDS.otherHintOnline : WORDS.otherHint}
          chevron
          onClick={onOther}
        />
      </List>
    </OnboardingStep>
  );
}
