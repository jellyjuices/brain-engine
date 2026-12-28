import { WizardStep } from "@/components/wizard-step/wizard-step.tsx";
import { copy } from "@/content/index.ts";
import { ONLINE_STEPS, ONLINE_TITLE, type OnlineScenario } from "./online-data.ts";
import { OnlineStepBody } from "./online-step-body.tsx";
import { useOnline } from "./use-online.ts";

export function OnlineWizard({
  scenario,
  onFinish,
  onSkip,
}: {
  scenario: OnlineScenario;
  onFinish: () => void;
  onSkip: () => void;
}) {
  const online = useOnline(scenario, onFinish);
  const { step, action } = online;
  const { question, hint } = ONLINE_STEPS[step]!;
  const count = ONLINE_STEPS.length;
  const last = step === count - 1;
  const canSkip = step < 2 || last || online.run.failed;
  return (
    <WizardStep
      title={ONLINE_TITLE}
      step={step}
      count={count}
      stepLabel={`${step + 1} of ${count}`}
      question={question}
      hint={hint}
      backLabel={copy.common.back}
      nextLabel={action.label}
      nextDisabled={action.disabled}
      nextBusy={action.busy}
      skipLabel="Not now"
      onSkip={canSkip ? (last ? onFinish : onSkip) : undefined}
      onBack={step === 1 ? () => online.setStep(0) : undefined}
      onNext={action.go}
    >
      <OnlineStepBody step={step} online={online} scenario={scenario} />
    </WizardStep>
  );
}
