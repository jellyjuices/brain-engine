import { useCallback } from "react";
import { Button } from "@/components/button/button.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { Stepper } from "@/components/stepper/stepper.tsx";
import { DevicesChapter } from "./go-online-chapter.tsx";
import type { OnlinePlace } from "./go-online-place.ts";
import { AgentChapter } from "./intake-runner-chapter.tsx";
import type { Runner } from "./intake-runner-data.ts";
import { AGENT_SCENES, DEVICE_SCENES, homeLook, type OnboardingScene } from "./onboarding-data.ts";
import { OnboardingEnd } from "./onboarding-end.tsx";
import { IntakeChapter } from "./onboarding-intake.tsx";
import { OnboardingMoment } from "./onboarding-moment.tsx";
import { OnboardingPage } from "./onboarding-page.tsx";
import { ONBOARDING_WORDS as WORDS } from "./onboarding-words.ts";
import { useOnboarding } from "./use-onboarding.ts";
import styles from "./onboarding.module.css";

export interface OnboardingFlowProps {
  scene: OnboardingScene;
  onAgain: () => void;
}

export function OnboardingFlow({ scene, onAgain }: OnboardingFlowProps) {
  const { place, progress, steps, save, open, next } = useOnboarding(scene);
  const { agent, answers } = progress;
  const look = homeLook(progress);
  const rail = <Stepper direction="row" label={WORDS.rail} steps={steps} />;
  const linkAgent = useCallback((linked: Runner) => save({ agent: linked }), [save]);
  const saveAnswers = useCallback((count: number) => save({ answers: count }), [save]);

  function leaveDevices(at?: OnlinePlace) {
    save({ place: at });
    next();
  }

  switch (place) {
    case "welcome":
      return (
        <OnboardingPage look={{ mood: "happy", box: true }} rail={rail}>
          <OnboardingMoment
            title={WORDS.welcome}
            text={WORDS.welcomeText}
            nextLabel={WORDS.start}
            onNext={next}
          />
        </OnboardingPage>
      );
    case "agent":
      return (
        <AgentChapter
          scene={AGENT_SCENES[scene]}
          agent={agent}
          host={progress.host}
          rail={rail}
          lookDone={look}
          nextLabel={WORDS.nextIntake}
          onLinked={linkAgent}
          onNext={next}
          onSkip={next}
        />
      );
    case "intake":
      return (
        <IntakeChapter
          agent={agent}
          answers={answers}
          rail={rail}
          look={look}
          nextLabel={WORDS.nextDevices}
          onSaved={saveAnswers}
          onNext={next}
        />
      );
    case "devices":
      return (
        <DevicesChapter
          scene={DEVICE_SCENES[scene]}
          place={progress.place}
          door={agent?.kind === "other"}
          linksAgent={agent?.kind === "other"}
          rail={rail}
          look={look}
          nextLabel={WORDS.nextEnd}
          onOnline={(host, device) => save({ host, device, place: undefined })}
          onNext={next}
          onLeave={leaveDevices}
        />
      );
    case "end":
      return (
        <OnboardingPage look={look} rail={rail}>
          <OnboardingEnd progress={progress} onChapter={open} onOpen={() => open("opened")} />
        </OnboardingPage>
      );
    default:
      return (
        <div className={styles.opened}>
          <EmptyState
            title={WORDS.opened}
            body={WORDS.openedBody}
            action={
              <Button variant="outlined" onClick={onAgain}>
                {WORDS.restart}
              </Button>
            }
          />
        </div>
      );
  }
}
