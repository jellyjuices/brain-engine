import {
  CheckCircleIcon,
  GlobeSimpleIcon,
  ShieldCheckIcon,
} from "@/components/icons/phosphor/index.ts";
import { ONLINE_WORDS } from "./go-online-data.ts";
import type { OnlinePlace } from "./go-online-place.ts";
import { OnboardingMoment } from "./onboarding-moment.tsx";
import { OnboardingPoints } from "./onboarding-points.tsx";

const { intro, goOn, finishLater } = ONLINE_WORDS;

function whereWeAre({ step }: OnlinePlace) {
  if (step < 2) return { icon: ShieldCheckIcon, ...goOn.notReady };
  if (step < 4) return { icon: CheckCircleIcon, ...goOn.ready };
  return { icon: GlobeSimpleIcon, ...goOn.online };
}

export interface GoOnlineIntroProps {
  place?: OnlinePlace;
  onLeave: () => void;
  onNext: () => void;
}

export function GoOnlineIntro({ place, onLeave, onNext }: GoOnlineIntroProps) {
  if (!place) return <OnboardingMoment {...intro} onSkip={onLeave} onNext={onNext} />;
  const { text, ...point } = whereWeAre(place);
  return (
    <OnboardingMoment
      title={goOn.title}
      text={text}
      skipLabel={finishLater}
      onSkip={onLeave}
      onNext={onNext}
    >
      <OnboardingPoints label={goOn.where} points={[point]} />
    </OnboardingMoment>
  );
}
