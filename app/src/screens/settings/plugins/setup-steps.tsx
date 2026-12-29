import { Stepper, type StepState } from "@/components/stepper/stepper.tsx";
import { copy } from "@/content/index.ts";
import type { Plugin } from "@/lib/sync/plugins-api.ts";
import type { SetupStep } from "./plugin-steps.ts";
import { SetupCopyStep } from "./setup-copy-step.tsx";
import { SetupPasteStep } from "./setup-paste-step.tsx";
import { SetupTypeStep } from "./setup-type-step.tsx";
import type { PluginBox } from "./use-plugins.ts";
import { useSetupRun } from "./use-setup-run.ts";

export interface SetupStepsProps {
  plugin: Plugin;
  box: PluginBox;
}

function stepState(step: number, current: number): StepState {
  if (step < current) return "done";
  return step === current ? "busy" : "waiting";
}

export function SetupSteps({ plugin, box }: SetupStepsProps) {
  const { title } = plugin;
  const setup = useSetupRun(plugin, box);
  const { steps, current, isLast, busy } = setup;

  function body({ kind, field }: SetupStep) {
    const shared = {
      title,
      field,
      last: isLast,
      busy,
      onNext: (typed?: string) => setup.next(field, typed),
      onCopy: () => setup.copyField(field),
    };
    if (kind === "type") return <SetupTypeStep {...shared} />;
    if (kind === "copy") return <SetupCopyStep {...shared} />;
    return (
      <SetupPasteStep {...shared} sending={setup.isSending} onNext={() => setup.next(field)} />
    );
  }

  return (
    <Stepper
      label={copy.plugins.steps(title)}
      steps={steps.map((step, at) => ({
        title: step.title,
        state: stepState(at, current),
        detail: at === current && body(step),
      }))}
    />
  );
}
