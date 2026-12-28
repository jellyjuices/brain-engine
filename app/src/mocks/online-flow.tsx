import { useState } from "react";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { APP_ADDRESS } from "./devices-data.ts";
import { OnlineChecklist } from "./online-checklist.tsx";
import { ONLINE_TITLE, type OnlineScenario } from "./online-data.ts";
import { OnlineWizard } from "./online-wizard.tsx";
import { SettingsTop } from "./settings-top.tsx";

export function OnlineFlow({
  scenario,
  layout,
}: {
  scenario: OnlineScenario;
  layout: "wizard" | "checklist";
}) {
  const [inSettings, setInSettings] = useState(scenario.startsWith("settings"));
  const [online, setOnline] = useState(scenario === "settingsOnline");
  const [connected, setConnected] = useState(scenario !== "offline");
  const Flow = layout === "wizard" ? OnlineWizard : OnlineChecklist;

  if (inSettings)
    return (
      <>
        <SettingsTop />
        <List>
          <ListRow
            title={ONLINE_TITLE}
            sub={online ? `Online at ${APP_ADDRESS}` : "Not online yet"}
            chevron
            onClick={() => setInSettings(false)}
          />
        </List>
      </>
    );
  if (scenario === "loading" || !connected)
    return (
      <>
        <PageHeader title={ONLINE_TITLE} />
        {connected ? (
          <EmptyState kind="loading" what="your setup" />
        ) : (
          <EmptyState
            kind="error"
            title="Your home server has no internet"
            body="Connect it, then try again. Your brain still works here."
            onRetry={() => setConnected(true)}
          />
        )}
      </>
    );
  return (
    <Flow
      scenario={online ? "settingsOnline" : scenario}
      onFinish={() => {
        setOnline(true);
        setInSettings(true);
        toast("Your brain is online");
      }}
      onSkip={() => {
        setInSettings(true);
        toast(`Skipped. Find it in Settings, "${ONLINE_TITLE}"`);
      }}
    />
  );
}
