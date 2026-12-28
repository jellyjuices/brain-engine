import { WizardStep, type WizardStepProps } from "@/components/wizard-step/wizard-step.tsx";
import { copy } from "@/content/index.ts";

export type SetupStepProps = Omit<
  WizardStepProps,
  "title" | "step" | "count" | "stepLabel" | "backLabel" | "nested" | "skipLabel"
>;

export function SetupStep(props: SetupStepProps) {
  return (
    <WizardStep
      title=""
      step={0}
      count={1}
      stepLabel=""
      backLabel={copy.common.back}
      skipLabel={copy.setup.skip}
      nested
      {...props}
    />
  );
}
