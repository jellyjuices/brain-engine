import { WizardStep, type WizardStepProps } from "@/components/wizard-step/wizard-step.tsx";
import { copy } from "@/content/index.ts";
import { ONBOARDING_WORDS } from "./onboarding-words.ts";

export type OnboardingStepProps = Omit<
  WizardStepProps,
  "title" | "step" | "count" | "stepLabel" | "backLabel" | "nested" | "skipLabel"
>;

export function OnboardingStep(props: OnboardingStepProps) {
  return (
    <WizardStep
      title=""
      step={0}
      count={1}
      stepLabel=""
      backLabel={copy.common.back}
      skipLabel={ONBOARDING_WORDS.skip}
      nested
      {...props}
    />
  );
}
