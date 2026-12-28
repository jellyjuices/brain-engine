import { useState } from "react";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { RUNNER_QUESTION, runnerTitle, type Runner, type RunnerScenario } from "./runner-data.ts";
import { RunnerOnePage } from "./runner-one-page.tsx";
import { RunnerSteps } from "./runner-steps.tsx";
import { SettingsTop } from "./settings-top.tsx";

type Place = "flow" | "settings" | "intake";

export function RunnerFlow({
  scenario,
  layout,
}: {
  scenario: RunnerScenario;
  layout: "steps" | "onePage";
}) {
  const fromSettings = scenario === "settings";
  const [place, setPlace] = useState<Place>(fromSettings ? "settings" : "flow");
  const [runner, setRunner] = useState<Runner>("model");
  const [answers, setAnswers] = useState(scenario !== "stopped");
  const Flow = layout === "steps" ? RunnerSteps : RunnerOnePage;

  function finish(picked: Runner) {
    setRunner(picked);
    setPlace(fromSettings ? "settings" : "intake");
    if (fromSettings) toast(`${runnerTitle(picked)} runs your intake`);
  }

  if (!answers)
    return (
      <>
        <PageHeader title={copy.nav.intake} />
        <EmptyState
          kind="error"
          title={copy.intake.offlineTitle}
          body={copy.intake.offlineBody}
          onRetry={() => setAnswers(true)}
        />
      </>
    );
  if (place === "settings")
    return (
      <>
        <SettingsTop />
        <List>
          <ListRow
            title={RUNNER_QUESTION}
            sub={runnerTitle(runner)}
            chevron
            onClick={() => setPlace("flow")}
          />
        </List>
      </>
    );
  if (place === "intake")
    return (
      <>
        <PageHeader title={copy.nav.intake} />
        <EmptyState
          title={
            runner === "claude" ? "Your intake runs in Claude" : "Your first question opens here"
          }
          body={
            runner === "claude"
              ? "Paste the start line in a new chat. Each answer is saved to your brain as you go."
              : "The intake itself is not part of this mock."
          }
        />
      </>
    );
  return (
    <Flow
      scenario={scenario}
      action={fromSettings ? "Use this model" : "Start the intake"}
      onDone={finish}
    />
  );
}
