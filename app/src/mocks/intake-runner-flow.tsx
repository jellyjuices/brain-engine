import { useCallback, useState } from "react";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { GoOnlineFlow } from "./go-online-flow.tsx";
import {
  CLAUDE,
  MODELS,
  RUNNER_WORDS,
  type Runner,
  type RunnerScene,
} from "./intake-runner-data.ts";
import { IntakeRunnerClaude } from "./intake-runner-claude.tsx";
import { IntakeRunnerPick } from "./intake-runner-pick.tsx";
import { IntakeRunnerReady } from "./intake-runner-ready.tsx";

type Step = "settings" | "pick" | "claude" | "intake" | "online";

export function IntakeRunnerFlow({ scene }: { scene: RunnerScene }) {
  const inSettings = scene === "settings";
  const [step, setStep] = useState<Step>(inSettings ? "settings" : "pick");
  const [runner, setRunner] = useState<Runner | null>(inSettings ? MODELS[0]! : null);
  const isClaude = runner?.id === CLAUDE.id;

  const finish = useCallback(
    (next: Runner) => {
      setRunner(next);
      if (!inSettings) return setStep("intake");
      setStep("settings");
      toast(RUNNER_WORDS.saved(next.name));
    },
    [inSettings],
  );
  const choose = useCallback(
    (next: Runner) => (next.id === CLAUDE.id ? setStep("claude") : finish(next)),
    [finish],
  );

  switch (step) {
    case "settings":
      return (
        <>
          <PageHeader title={copy.settings.title} />
          <SectionHeader title={copy.settings.homeServer} />
          <List>
            <ListRow
              title={RUNNER_WORDS.question}
              sub={runner?.name}
              chevron
              onClick={() => setStep("pick")}
            />
          </List>
        </>
      );
    case "claude":
      return <IntakeRunnerClaude onBack={() => setStep("pick")} onFinish={() => finish(CLAUDE)} />;
    case "intake":
      return (
        <IntakeRunnerReady
          model={isClaude ? null : (runner?.name ?? null)}
          onAfter={() => setStep("online")}
        />
      );
    case "online":
      return <GoOnlineFlow scene={isClaude ? "claude" : "intake"} />;
    default:
      return (
        <IntakeRunnerPick
          scene={scene}
          current={runner}
          onClose={inSettings ? () => setStep("settings") : undefined}
          onUse={choose}
        />
      );
  }
}
