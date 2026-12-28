import { useState } from "react";
import { WizardStep } from "@/components/wizard-step/wizard-step.tsx";
import { copy } from "@/content/index.ts";
import { RunnerChoice } from "./runner-choice.tsx";
import { RunnerClaude } from "./runner-claude.tsx";
import { RUNNER_HINT, RUNNER_QUESTION, type Runner, type RunnerScenario } from "./runner-data.ts";
import { RunnerModel } from "./runner-model.tsx";
import { useRunner } from "./use-runner.ts";

export interface RunnerFlowProps {
  scenario: RunnerScenario;
  action: string;
  onDone: (runner: Runner) => void;
}

const SETUP_QUESTIONS = { model: "Pick a model", claude: "Connect Claude" };

export function RunnerSteps({ scenario, action, onDone }: RunnerFlowProps) {
  const state = useRunner(scenario);
  const [step, setStep] = useState(0);
  const { runner } = state;
  return (
    <WizardStep
      title={copy.nav.intake}
      step={step}
      count={2}
      stepLabel={`${step + 1} of 2`}
      question={step === 0 ? RUNNER_QUESTION : SETUP_QUESTIONS[runner]}
      hint={step === 0 ? RUNNER_HINT : undefined}
      backLabel={copy.common.back}
      nextLabel={step === 0 ? "Next" : runner === "claude" ? copy.common.done : action}
      nextDisabled={step === 1 && !state.ready}
      onBack={step === 1 ? () => setStep(0) : undefined}
      onNext={() => (step === 0 ? setStep(1) : onDone(runner))}
    >
      {step === 0 && <RunnerChoice state={state} />}
      {step === 1 && runner === "model" && <RunnerModel state={state} />}
      {step === 1 && runner === "claude" && <RunnerClaude tokenFails={scenario === "tokenError"} />}
    </WizardStep>
  );
}
