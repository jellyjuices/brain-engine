import { BriefcaseIcon, UserIcon } from "@/components/icons/phosphor/index.ts";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { copy } from "@/content/index.ts";
import type { IntakeTrack } from "@/lib/sync/intake.ts";
import { SetupMoment } from "../setup-moment.tsx";

const words = copy.setup;

export interface IntakeIntroProps {
  name: string;
  isClaude: boolean;
  onChat: () => void;
  onTrack: (track: IntakeTrack) => void;
  onSkip: () => void;
}

export function IntakeIntro({ name, isClaude, onChat, onTrack, onSkip }: IntakeIntroProps) {
  const shared = { title: words.intake, later: words.intakeLater, onSkip };
  if (isClaude)
    return <SetupMoment {...shared} text={words.intakeText("Claude")} onNext={onChat} />;
  return (
    <SetupMoment {...shared} text={words.intakeText(name)}>
      <List label={words.intakeStart}>
        <ListRow
          icon={BriefcaseIcon}
          title={words.work}
          sub={words.workHint}
          chevron
          onClick={() => onTrack("work")}
        />
        <ListRow
          icon={UserIcon}
          title={words.life}
          sub={words.lifeHint}
          chevron
          onClick={() => onTrack("self")}
        />
      </List>
    </SetupMoment>
  );
}
