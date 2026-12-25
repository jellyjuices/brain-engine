import { useState } from "react";
import { copy } from "@/content/index.ts";
import { AgentChapter } from "./intake-runner-chapter.tsx";
import { MODELS, RUNNER_WORDS, type Runner, type RunnerScene } from "./intake-runner-data.ts";
import { homeLook } from "./onboarding-data.ts";
import { OnboardingSettings } from "./onboarding-settings.tsx";

export function AgentStory({ scene }: { scene: RunnerScene }) {
  const inSettings = scene === "settings";
  const [open, setOpen] = useState(!inSettings);
  const [seen, setSeen] = useState(inSettings);
  const [agent, setAgent] = useState<Runner | null>(inSettings ? MODELS[0]! : null);

  function close() {
    setSeen(true);
    setOpen(false);
  }

  if (!open)
    return (
      <OnboardingSettings
        row="agent"
        value={agent?.name ?? RUNNER_WORDS.notSetUp}
        onOpen={() => setOpen(true)}
      />
    );
  return (
    <AgentChapter
      scene={scene}
      start={seen ? "pick" : "intro"}
      agent={agent}
      lookDone={homeLook({ agent, answers: 0, host: null, device: null })}
      nextLabel={copy.common.done}
      onLinked={setAgent}
      onNext={close}
      onSkip={seen ? undefined : close}
      onClose={close}
    />
  );
}
