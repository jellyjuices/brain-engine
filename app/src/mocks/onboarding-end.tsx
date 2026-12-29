import { SetupRows } from "@/screens/setup/setup-rows.tsx";
import { ONLINE_WORDS } from "./go-online-data.ts";
import { RUNNER_WORDS } from "./intake-runner-data.ts";
import { CHAPTERS, isDone, type Chapter, type Progress } from "./onboarding-data.ts";
import { OnboardingMoment } from "./onboarding-moment.tsx";
import { ONBOARDING_WORDS as WORDS } from "./onboarding-words.ts";

function valueOf(chapter: Chapter, progress: Progress): string {
  const { agent, answers, host, place } = progress;
  if (chapter === "agent") {
    if (!agent) return RUNNER_WORDS.notSetUp;
    return isDone(chapter, progress) ? agent.name : agent.from;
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
  const rows = CHAPTERS.map((chapter) => ({
    title: WORDS.chapters[chapter],
    value: valueOf(chapter, progress),
    done: isDone(chapter, progress),
    onOpen: () => onChapter(chapter),
  }));
  return (
    <OnboardingMoment
      title={WORDS.end}
      text={rows.every(({ done }) => done) ? undefined : WORDS.endSome}
      nextLabel={WORDS.open}
      onNext={onOpen}
    >
      <SetupRows rows={rows} />
    </OnboardingMoment>
  );
}
