import { Button } from "@/components/button/button.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { RUNNER_WORDS } from "./intake-runner-data.ts";

export function IntakeRunnerReady({
  model,
  onAfter,
}: {
  model: string | null;
  onAfter: () => void;
}) {
  return (
    <EmptyState
      title={RUNNER_WORDS.opensTitle}
      body={model ? RUNNER_WORDS.opensModel(model) : RUNNER_WORDS.opensClaude}
      action={
        <Button variant="outlined" onClick={onAfter}>
          {RUNNER_WORDS.after}
        </Button>
      }
    />
  );
}
