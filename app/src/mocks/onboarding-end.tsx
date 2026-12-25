import { CheckIcon } from "@phosphor-icons/react";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { copy } from "@/content/index.ts";
import { ONLINE_WORDS } from "./go-online-data.ts";
import { RUNNER_WORDS } from "./intake-runner-data.ts";
import { CHAPTERS, isDone, type Chapter, type Progress } from "./onboarding-data.ts";
import { OnboardingMoment } from "./onboarding-moment.tsx";
import { ONBOARDING_WORDS as WORDS } from "./onboarding-words.ts";

function valueOf(chapter: Chapter, { agent, answers, host, place }: Progress): string {
  if (chapter === "agent") {
    if (!agent) return RUNNER_WORDS.notSetUp;
    return agent.kind === "other" ? agent.from : agent.name;
  }
  if (chapter === "intake") return answers ? WORDS.saved(answers) : WORDS.notStarted;
  return host ?? (place ? ONLINE_WORDS.notFinished : ONLINE_WORDS.notSetUp);
}

export interface OnboardingEndProps {
  progress: Progress;
  onChapter: (chapter: Chapter) => void;
  onOpen: () => void;
}

export function OnboardingEnd({ progress, onChapter, onOpen }: OnboardingEndProps) {
  const all = CHAPTERS.every((chapter) => isDone(chapter, progress));
  return (
    <OnboardingMoment
      title={WORDS.end}
      text={all ? WORDS.endAll : WORDS.endSome}
      nextLabel={WORDS.open}
      onNext={onOpen}
    >
      <List label={WORDS.endRows}>
        {CHAPTERS.map((chapter) => {
          const done = isDone(chapter, progress);
          return (
            <ListRow
              key={chapter}
              title={WORDS.chapters[chapter]}
              sub={done && chapter === "agent" ? progress.agent?.name : valueOf(chapter, progress)}
              end={done && <CheckIcon aria-label={copy.common.done} />}
              chevron={!done}
              onClick={done ? undefined : () => onChapter(chapter)}
            />
          );
        })}
      </List>
    </OnboardingMoment>
  );
}
