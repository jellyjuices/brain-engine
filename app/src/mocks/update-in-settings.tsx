import { useState } from "react";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { Panel } from "@/components/panel/panel.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { copy } from "@/content/index.ts";
import { SettingsTop } from "./settings-top.tsx";
import { UpdateBody } from "./update-body.tsx";
import { NEW_VERSION, NO_UPDATE_WORDS, OLD_VERSION, type UpdateScenario } from "./update-data.ts";
import { UpdateSheet } from "./update-sheet.tsx";
import { UpdateVersionRow } from "./update-version-row.tsx";
import { useUpdate, type UpdateState } from "./use-update.ts";

type Layout = "inline" | "sheet";

function updateTitle({ started, run }: UpdateState): string {
  if (run.done) return `Updated to ${NEW_VERSION}`;
  if (run.failed) return "The update did not finish";
  return started ? `Updating to ${NEW_VERSION}` : `Update ready: ${NEW_VERSION}`;
}

function AppPart({ scenario, layout }: { scenario: UpdateScenario; layout: Layout }) {
  const update = useUpdate(scenario);
  const words = NO_UPDATE_WORDS[scenario];
  const title = updateTitle(update);
  return (
    <>
      <List>
        <UpdateVersionRow update={update} canCheck={!words} />
        {words && <ListRow title={words} />}
        {update.found && layout === "sheet" && <UpdateSheet update={update} title={title} />}
      </List>
      {update.found && layout === "inline" && (
        <>
          <SectionHeader title={title} />
          <Panel label={title}>
            <UpdateBody update={update} />
          </Panel>
        </>
      )}
    </>
  );
}

function AppSection({ scenario, layout }: { scenario: UpdateScenario; layout: Layout }) {
  const [failed, setFailed] = useState(scenario === "error");
  if (scenario === "loading") return <EmptyState kind="loading" what="the version" size="sm" />;
  if (failed)
    return (
      <EmptyState kind="error" what="the version" size="sm" onRetry={() => setFailed(false)} />
    );
  if (scenario === "offline")
    return (
      <List>
        <ListRow
          title={copy.settings.version}
          sub={`${OLD_VERSION}. Connect to your home server to check for an update.`}
        />
      </List>
    );
  return <AppPart scenario={scenario} layout={layout} />;
}

export function UpdateInSettings({
  scenario,
  layout,
}: {
  scenario: UpdateScenario;
  layout: Layout;
}) {
  return (
    <>
      <SettingsTop />
      <SectionHeader title={copy.settings.app} />
      <AppSection scenario={scenario} layout={layout} />
    </>
  );
}
