import { WizardStep, type WizardStepProps } from "@/components/wizard-step/wizard-step.tsx";
import { ONLINE_WORDS, type RunItem } from "./go-online-data.ts";
import { GoOnlineRunList } from "./go-online-run-list.tsx";
import type { MockRun } from "./go-online-run.ts";

export type WizardShared = Pick<
  WizardStepProps,
  "title" | "step" | "count" | "stepLabel" | "backLabel" | "nested"
> & { onClose: () => void; onLeave: () => void };

export interface RunWords {
  question: string;
  hint: string;
  next: string;
  busy: string;
  done: string;
  doneHint: string;
}

export interface GoOnlineRunStepProps {
  shared: WizardShared;
  words: RunWords;
  items: RunItem[];
  run: MockRun;
  onBack?: () => void;
  onDone: () => void;
}

function wordsNow(run: MockRun, words: RunWords) {
  if (run.failed) return { question: ONLINE_WORDS.stopped, nextLabel: ONLINE_WORDS.tryAgain };
  if (run.finished)
    return { question: words.done, hint: words.doneHint, nextLabel: ONLINE_WORDS.next };
  return { question: words.question, hint: words.hint, nextLabel: words.next };
}

export function GoOnlineRunStep({
  shared,
  words,
  items,
  run,
  onBack,
  onDone,
}: GoOnlineRunStepProps) {
  return (
    <WizardStep
      {...shared}
      {...wordsNow(run, words)}
      nextBusy={run.started && !run.failed && !run.finished}
      nextBusyLabel={words.busy}
      onNext={run.finished ? onDone : run.start}
      onBack={run.started ? undefined : onBack}
      skipLabel={ONLINE_WORDS.finishLater}
      onSkip={run.failed ? shared.onLeave : undefined}
    >
      <GoOnlineRunList label={words.question} items={items} run={run} />
    </WizardStep>
  );
}
