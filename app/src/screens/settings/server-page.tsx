import { ChartPieIcon } from "@/components/icons/phosphor/index.ts";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { copy } from "@/content/index.ts";
import { storageTotal } from "@/lib/sync/storage-size.ts";
import { AgentRow } from "./agent-row.tsx";
import { AwayServer } from "./away-server.tsx";
import { HomeServer } from "./home-server.tsx";
import { OpenRow } from "./open-row.tsx";
import { RestartRow } from "./restart-row.tsx";
import type { SettingsState } from "./use-settings.ts";

export function ServerPage({ settings }: { settings: SettingsState }) {
  const { away, restart, storage, update } = settings;
  if (away) return <AwayServer settings={settings} />;
  const { loaded } = storage;
  return (
    <>
      {!restart.busy && (
        <List>
          <ListRow title={copy.settings.connected} sub={copy.settings.connectedHint} />
        </List>
      )}
      <List>
        <AgentRow loaded={settings.agent.loaded} />
        <OpenRow
          page="server/storage"
          icon={ChartPieIcon}
          title={copy.settings.storage}
          sub={loaded.kind === "ready" ? storageTotal(loaded.data) : undefined}
        />
      </List>
      <section aria-live="polite">
        <SectionHeader title={copy.settings.serverVersion} />
        <HomeServer update={update} />
      </section>
      <div aria-live="polite">
        <List>
          <RestartRow restart={restart} />
        </List>
      </div>
    </>
  );
}
