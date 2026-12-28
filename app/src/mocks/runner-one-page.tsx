import { WizardStep } from "@/components/wizard-step/wizard-step.tsx";
import { copy } from "@/content/index.ts";
import { RunnerChoice } from "./runner-choice.tsx";
import { RunnerClaude } from "./runner-claude.tsx";
import { RUNNER_HINT, RUNNER_QUESTION } from "./runner-data.ts";
import { RunnerModel } from "./runner-model.tsx";
import type { RunnerFlowProps } from "./runner-steps.tsx";
import { useRunner } from "./use-runner.ts";

export function RunnerOnePage({ scenario, action, onDone }: RunnerFlowProps) {
  const state = useRunner(scenario);
  const { runner } = state;
  return (
    <WizardStep
      title={copy.nav.intake}
      step={0}
      count={1}
      stepLabel=""
      question={RUNNER_QUESTION}
      hint={RUNNER_HINT}
      backLabel={copy.common.back}
      nextLabel={runner === "claude" ? copy.common.done : action}
      nextDisabled={!state.ready}
      onNext={() => onDone(runner)}
    >
      <RunnerChoice state={state} />
      {runner === "model" ? (
        <RunnerModel state={state} />
      ) : (
        <RunnerClaude tokenFails={scenario === "tokenError"} />
      )}
    </WizardStep>
  );
}
