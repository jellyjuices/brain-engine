import { BriefcaseIcon, UserIcon } from "@phosphor-icons/react";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import type { MockTrack } from "./intake-track-data.ts";
import { OnboardingMoment } from "./onboarding-moment.tsx";
import { ONBOARDING_WORDS as WORDS } from "./onboarding-words.ts";

export interface OnboardingIntakeIntroProps {
  isClaude: boolean;
  onChat: () => void;
  onTrack: (track: MockTrack) => void;
  onSkip: () => void;
}

export function OnboardingIntakeIntro(props: OnboardingIntakeIntroProps) {
  const { isClaude, onChat, onTrack, onSkip } = props;
  const shared = {
    title: WORDS.intake,
    later: WORDS.intakeLater,
    skipLabel: WORDS.skip,
    onSkip,
  };
  if (isClaude)
    return (
      <OnboardingMoment
        {...shared}
        text={WORDS.intakeClaudeText}
        nextLabel={WORDS.intakeNext}
        onNext={onChat}
      />
    );
  return (
    <OnboardingMoment {...shared} text={WORDS.intakeText}>
      <List label={WORDS.intakeStart}>
        <ListRow
          icon={BriefcaseIcon}
          title={WORDS.work}
          sub={WORDS.workHint}
          chevron
          onClick={() => onTrack("work")}
        />
        <ListRow
          icon={UserIcon}
          title={WORDS.life}
          sub={WORDS.lifeHint}
          chevron
          onClick={() => onTrack("self")}
        />
      </List>
    </OnboardingMoment>
  );
}
