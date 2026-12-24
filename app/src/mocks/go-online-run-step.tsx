import { WizardStep, type WizardStepProps } from "@/components/wizard-step/wizard-step.tsx";
import { ONLINE_WORDS, type RunItem } from "./go-online-data.ts";
import { GoOnlineRunList } from "./go-online-run-list.tsx";
import type { MockRun } from "./go-online-run.ts";

export interface GoOnlineRunStepProps {
  shared: Pick<WizardStepProps, "title" | "step" | "count" | "stepLabel" | "backLabel" | "onClose">;
  question: string;
  doneQuestion?: string;
  hint: string;
  startLabel: string;
  items: RunItem[];
  run: MockRun;
  onBack?: () => void;
  onDone: () => void;
}

function nextLabel(run: MockRun, startLabel: string): string {
  if (run.failed) return ONLINE_WORDS.tryAgain;
  return run.finished ? ONLINE_WORDS.next : startLabel;
}

export function GoOnlineRunStep({
  shared,
  question,
  doneQuestion = question,
  hint,
  startLabel,
  items,
  run,
  onBack,
  onDone,
}: GoOnlineRunStepProps) {
  return (
    <WizardStep
      {...shared}
      question={run.finished ? doneQuestion : question}
      hint={hint}
      nextLabel={nextLabel(run, startLabel)}
      nextBusy={run.started && !run.failed && !run.finished}
      onNext={run.finished ? onDone : run.start}
      onBack={run.started ? undefined : onBack}
    >
      <GoOnlineRunList label={question} items={items} run={run} />
    </WizardStep>
  );
}
