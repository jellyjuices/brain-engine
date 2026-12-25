import { useCallback, useState, type ReactNode } from "react";
import type { HomeSceneProps } from "@/components/illustration/home-scene.tsx";
import type { Runner } from "./intake-runner-data.ts";
import { useDarkPage } from "./intake-track-dark.ts";
import type { MockTrack } from "./intake-track-data.ts";
import { OnboardingAsk } from "./onboarding-ask.tsx";
import { OnboardingChat } from "./onboarding-chat.tsx";
import { OnboardingIntakeDone } from "./onboarding-intake-done.tsx";
import { OnboardingIntakeIntro } from "./onboarding-intake-intro.tsx";
import { OnboardingPage } from "./onboarding-page.tsx";

type Beat = "intro" | "chat" | "ask" | "done";

export interface IntakeChapterProps {
  agent: Runner | null;
  answers: number;
  rail: ReactNode;
  look: HomeSceneProps;
  nextLabel: string;
  onSaved: (answers: number) => void;
  onNext: () => void;
}

function NightPage({ children, ...page }: Parameters<typeof OnboardingPage>[0]) {
  useDarkPage();
  return <OnboardingPage {...page}>{children}</OnboardingPage>;
}

export function IntakeChapter(props: IntakeChapterProps) {
  const { agent, answers, rail, look, nextLabel, onSaved, onNext } = props;
  const [beat, setBeat] = useState<Beat>("intro");
  const [track, setTrack] = useState<MockTrack>("work");
  const isClaude = agent?.kind === "claude";

  const finish = useCallback(
    (count: number) => {
      if (count === 0) return onNext();
      onSaved(count);
      setBeat("done");
    },
    [onSaved, onNext],
  );

  function start(next: MockTrack) {
    setTrack(next);
    setBeat("ask");
  }

  if (beat === "ask") return <OnboardingAsk track={track} rail={rail} onFinish={finish} />;
  if (beat === "done")
    return (
      <OnboardingPage look={look} rail={rail}>
        <OnboardingIntakeDone
          agent={agent}
          answers={answers}
          nextLabel={nextLabel}
          onNext={onNext}
        />
      </OnboardingPage>
    );
  return (
    <NightPage
      look={{ night: true, visitor: true, mood: "hope" }}
      rail={rail}
      working={beat === "chat"}
    >
      {beat === "chat" ? (
        <OnboardingChat onBack={() => setBeat("intro")} onSkip={onNext} onAnswered={finish} />
      ) : (
        <OnboardingIntakeIntro
          isClaude={isClaude}
          onChat={() => setBeat("chat")}
          onTrack={start}
          onSkip={onNext}
        />
      )}
    </NightPage>
  );
}
