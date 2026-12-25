import { WizardStep, type WizardStepProps } from "@/components/wizard-step/wizard-step.tsx";
import { copy } from "@/content/index.ts";

export type OnboardingStepProps = Omit<
  WizardStepProps,
  "title" | "step" | "count" | "stepLabel" | "backLabel" | "nested"
>;

export function OnboardingStep(props: OnboardingStepProps) {
  return (
    <WizardStep
      title=""
      step={0}
      count={1}
      stepLabel=""
      backLabel={copy.common.back}
      nested
      {...props}
    />
  );
}
