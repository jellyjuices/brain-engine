import { ArrowClockwiseIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { copy } from "@/content/index.ts";
import type { CodeProblem } from "@/lib/flows/link/link-flow.ts";
import { thisDevice } from "@/lib/platform/this-device.ts";
import { LinkPage } from "./link-page.tsx";
import { LinkState } from "./link-state.tsx";

export interface LinkProblemPageProps {
  problem: CodeProblem;
  onRetry: () => void;
}

export function LinkProblemPage({ problem, onRetry }: LinkProblemPageProps) {
  return (
    <LinkPage view="problem" title={copy.pairing.link}>
      <LinkState
        {...copy.pairing.problems[problem]}
        drawing={{ pose: "apart", mood: "sad", laptop: thisDevice().type === "laptop" }}
        failed
        offline={problem === "offline"}
        action={
          <Button icon={ArrowClockwiseIcon} onClick={onRetry}>
            {copy.common.tryAgain}
          </Button>
        }
      />
    </LinkPage>
  );
}
