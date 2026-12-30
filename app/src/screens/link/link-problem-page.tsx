import { ArrowClockwiseIcon } from "@/components/icons/phosphor/index.ts";
import { Button } from "@/components/button/button.tsx";
import { copy } from "@/content/index.ts";
import type { CodeProblem } from "@/lib/flows/link/link-flow.ts";
import { thisDevice } from "@/lib/platform/this-device.ts";
import { LinkPage } from "./link-page.tsx";
import { LinkState } from "./link-state.tsx";

const PROBLEMS = {
  ...copy.pairing.problems,
  refused: copy.pairing.refused,
  timedOut: copy.pairing.timedOut,
};

export interface LinkProblemPageProps {
  problem: CodeProblem | "refused" | "timedOut";
  onRetry: () => void;
}

export function LinkProblemPage({ problem, onRetry }: LinkProblemPageProps) {
  const isOver = problem === "refused" || problem === "timedOut";
  return (
    <LinkPage view="problem" title={copy.pairing.link}>
      <LinkState
        {...PROBLEMS[problem]}
        drawing={{ pose: "apart", mood: "sad", laptop: thisDevice().type === "laptop" }}
        failed
        offline={problem === "offline"}
        action={
          <Button icon={ArrowClockwiseIcon} onClick={onRetry}>
            {isOver ? copy.pairing.startAgain : copy.common.tryAgain}
          </Button>
        }
      />
    </LinkPage>
  );
}
