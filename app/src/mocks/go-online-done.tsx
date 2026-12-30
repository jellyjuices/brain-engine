import { DevicesIcon, GlobeSimpleIcon, HouseLineIcon } from "@/components/icons/phosphor/index.ts";
import { ONLINE_WORDS } from "./go-online-data.ts";
import { OnboardingMoment } from "./onboarding-moment.tsx";
import { OnboardingPoints, type Point } from "./onboarding-points.tsx";

const words = ONLINE_WORDS.done;

const KEEP_ON: Point = { icon: HouseLineIcon, title: words.keepOn, sub: words.keepOnHint };
const LINK_MORE: Point = { icon: DevicesIcon, title: words.more, sub: words.moreHint };

export interface GoOnlineDoneProps {
  host: string;
  device: string | null;
  nextLabel?: string;
  onNext: () => void;
}

export function GoOnlineDone({ host, device, nextLabel, onNext }: GoOnlineDoneProps) {
  const address: Point = { icon: GlobeSimpleIcon, title: host, sub: words.address };
  const link = device ? LINK_MORE : { ...LINK_MORE, title: ONLINE_WORDS.title };
  return (
    <OnboardingMoment
      title={device ? words.device(device) : words.noDevice}
      nextLabel={nextLabel}
      onNext={onNext}
    >
      <OnboardingPoints label={words.facts} points={[address, KEEP_ON, link]} />
    </OnboardingMoment>
  );
}
