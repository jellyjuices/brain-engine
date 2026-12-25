import { useState, type ReactNode } from "react";
import type { HomeSceneProps } from "@/components/illustration/home-scene.tsx";
import { ONLINE_WORDS, type OnlineScene } from "./go-online-data.ts";
import { GoOnlineDone } from "./go-online-done.tsx";
import type { OnlinePlace } from "./go-online-place.ts";
import { GoOnlineWizard } from "./go-online-wizard.tsx";
import { OnboardingMoment } from "./onboarding-moment.tsx";
import { OnboardingPage } from "./onboarding-page.tsx";

const { intro, goOn, signIn, finishLater } = ONLINE_WORDS;

export interface DevicesChapterProps {
  scene: OnlineScene;
  place?: OnlinePlace;
  linksAgent?: boolean;
  door?: boolean;
  rail?: ReactNode;
  look: HomeSceneProps;
  nextLabel: string;
  onOnline: (host: string, device: string | null) => void;
  onNext: () => void;
  onLeave: (place?: OnlinePlace) => void;
}

function whereWeAre({ step }: OnlinePlace): string {
  if (step < 2) return goOn.notReady;
  return step < 4 ? goOn.ready : goOn.online;
}

export function DevicesChapter(props: DevicesChapterProps) {
  const { scene, place, linksAgent, door, rail, look, nextLabel, onOnline, onNext, onLeave } =
    props;
  const [beat, setBeat] = useState<"intro" | "wizard" | "done">("intro");
  const [online, setOnline] = useState<{ host: string; device: string | null }>();

  function finish(host: string, device: string | null) {
    onOnline(host, device);
    setOnline({ host, device });
    setBeat("done");
  }

  function step() {
    if (beat === "done" && online)
      return (
        <GoOnlineDone {...online} linksAgent={linksAgent} nextLabel={nextLabel} onNext={onNext} />
      );
    if (beat === "wizard")
      return (
        <GoOnlineWizard
          scene={scene}
          nested
          door={door}
          from={place}
          onBack={() => setBeat("intro")}
          onLeave={(started, at) => onLeave(started ? at : undefined)}
          onFinish={finish}
        />
      );
    return (
      <OnboardingMoment
        title={place ? goOn.title : intro.title}
        text={place ? whereWeAre(place) : intro.text}
        later={place ? undefined : intro.later}
        skipLabel={place ? finishLater : signIn.skip}
        onSkip={() => onLeave(place)}
        nextLabel={place ? goOn.next : intro.next}
        onNext={() => setBeat("wizard")}
      />
    );
  }

  return (
    <OnboardingPage
      look={{ ...look, devices: beat === "done" || (beat === "intro" && !place) }}
      rail={rail}
      working={beat === "wizard"}
    >
      {step()}
    </OnboardingPage>
  );
}
