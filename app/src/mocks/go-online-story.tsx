import { useState } from "react";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { DevicesChapter } from "./go-online-chapter.tsx";
import { ONLINE_WORDS, type OnlineScene } from "./go-online-data.ts";
import type { OnlinePlace } from "./go-online-place.ts";
import { OnboardingSettings } from "./onboarding-settings.tsx";

export function DevicesStory({ scene }: { scene: OnlineScene }) {
  const [open, setOpen] = useState(scene !== "settings");
  const [host, setHost] = useState<string | null>(null);
  const [place, setPlace] = useState<OnlinePlace>();

  function leave(at?: OnlinePlace) {
    setPlace(at);
    setOpen(false);
    toast(ONLINE_WORDS.later);
  }

  if (!open)
    return (
      <OnboardingSettings
        row="devices"
        value={host ?? (place ? ONLINE_WORDS.notFinished : ONLINE_WORDS.notSetUp)}
        onOpen={host ? undefined : () => setOpen(true)}
      />
    );
  return (
    <DevicesChapter
      scene={scene}
      place={place}
      nextLabel={copy.common.done}
      onOnline={setHost}
      onNext={() => setOpen(false)}
      onLeave={leave}
    />
  );
}
