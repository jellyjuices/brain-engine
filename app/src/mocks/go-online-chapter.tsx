import { useState, type ReactNode } from "react";
import type { HomeMoment } from "@/components/illustration/home-scene.tsx";
import type { OnlineScene } from "./go-online-data.ts";
import { GoOnlineDone } from "./go-online-done.tsx";
import { GoOnlineIntro } from "./go-online-intro.tsx";
import type { OnlinePlace } from "./go-online-place.ts";
import { GoOnlineWizard } from "./go-online-wizard.tsx";
import { OnboardingPage } from "./onboarding-page.tsx";

export interface DevicesChapterProps {
  scene: OnlineScene;
  place?: OnlinePlace;
  door?: boolean;
  rail?: ReactNode;
  nextLabel?: string;
  onOnline: (host: string, device: string | null) => void;
  onNext: () => void;
  onLeave: (place?: OnlinePlace) => void;
}

export function DevicesChapter(props: DevicesChapterProps) {
  const { scene, place, door, rail, nextLabel, onOnline, onNext, onLeave } = props;
  const [beat, setBeat] = useState<"intro" | "wizard" | "done">("intro");
  const [online, setOnline] = useState<{ host: string; device: string | null }>();

  function finish(host: string, device: string | null) {
    onOnline(host, device);
    setOnline({ host, device });
    setBeat("done");
  }

  function moment(): HomeMoment {
    if (beat === "done") return online?.device ? "deviceLinked" : "online";
    return beat === "wizard" || place ? "plugIn" : "linkDevices";
  }

  function step() {
    if (beat === "done" && online)
      return <GoOnlineDone {...online} nextLabel={nextLabel} onNext={onNext} />;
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
      <GoOnlineIntro
        place={place}
        onLeave={() => onLeave(place)}
        onNext={() => setBeat("wizard")}
      />
    );
  }

  return (
    <OnboardingPage look={{ moment: moment() }} rail={rail} working={beat === "wizard"}>
      {step()}
    </OnboardingPage>
  );
}
