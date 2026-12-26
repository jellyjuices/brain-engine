import { BookOpenTextIcon, ChatCircleDotsIcon, CheckCircleIcon } from "@phosphor-icons/react";
import { useCallback, useState, type ReactNode } from "react";
import type { HomeSceneProps } from "@/components/illustration/home-scene.tsx";
import {
  MODELS,
  RUNNER_WORDS as WORDS,
  type Runner,
  type RunnerScene,
} from "./intake-runner-data.ts";
import { IntakeRunnerDone } from "./intake-runner-done.tsx";
import { useModelSearch } from "./intake-runner-search.ts";
import { agentLook, type AgentBeat } from "./intake-runner-look.ts";
import { IntakeRunnerSteps } from "./intake-runner-steps.tsx";
import { OnboardingMoment } from "./onboarding-moment.tsx";
import { OnboardingPage } from "./onboarding-page.tsx";
import { OnboardingPoints, type Point } from "./onboarding-points.tsx";

const WHAT_IT_DOES: Point[] = [
  { icon: ChatCircleDotsIcon, title: WORDS.introAsks },
  { icon: BookOpenTextIcon, title: WORDS.introReads },
  { icon: CheckCircleIcon, title: WORDS.introApprove },
];

export interface AgentChapterProps {
  scene: RunnerScene;
  start?: "intro" | "pick";
  agent: Runner | null;
  host?: string | null;
  rail?: ReactNode;
  lookDone: HomeSceneProps;
  nextLabel?: string;
  onLinked: (agent: Runner) => void;
  onNext: () => void;
  onSkip?: () => void;
  onClose?: () => void;
}

export function AgentChapter(props: AgentChapterProps) {
  const { scene, start = "intro", agent, host, rail, lookDone, nextLabel } = props;
  const { onLinked, onNext, onSkip, onClose } = props;
  const [beat, setBeat] = useState<AgentBeat>(start);
  const link = useCallback(
    (next: Runner) => {
      onLinked(next);
      setBeat("done");
    },
    [onLinked],
  );
  const search = useModelSearch(scene, link, agent?.kind === "local" ? agent : MODELS[0]);

  function step() {
    if (beat === "intro")
      return (
        <OnboardingMoment
          title={WORDS.intro}
          text={WORDS.introText}
          later={WORDS.introLater}
          onSkip={onSkip}
          onNext={() => setBeat("pick")}
        >
          <OnboardingPoints label={WORDS.introPoints} points={WHAT_IT_DOES} />
        </OnboardingMoment>
      );
    if (beat === "done" && agent)
      return (
        <IntakeRunnerDone
          agent={agent}
          waits={agent.kind === "other" && !host}
          nextLabel={nextLabel}
          onNext={onNext}
        />
      );
    return (
      <IntakeRunnerSteps
        beat={beat}
        search={search}
        host={host}
        onBeat={setBeat}
        onLinked={link}
        onSkip={onSkip}
        onClose={start === "pick" ? onClose : () => setBeat("intro")}
      />
    );
  }

  return (
    <OnboardingPage
      look={agentLook(beat, search.status, lookDone)}
      rail={rail}
      working={beat !== "intro" && beat !== "done"}
    >
      {step()}
    </OnboardingPage>
  );
}
