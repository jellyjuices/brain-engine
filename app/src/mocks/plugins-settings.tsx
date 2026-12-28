import { useState } from "react";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { Switch } from "@/components/switch/switch.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { CareRow } from "@/screens/settings/care-row.tsx";
import { LockAfterRow } from "@/screens/settings/lock-after-row.tsx";
import { copy } from "@/content/index.ts";
import {
  PLUGIN_SAMPLES,
  PLUGIN_WORDS,
  pluginStatus,
  statusLine,
  type PluginSample,
  type PluginScenario,
} from "./plugins-data.ts";
import { PluginSetupSheet } from "./plugins-setup-sheet.tsx";

type SwitchPlace = "row" | "sheet";

interface PluginsProps {
  scenario: PluginScenario;
  switchIn: SwitchPlace;
}

export function PluginSettings(props: PluginsProps) {
  return (
    <>
      <PageHeader title={copy.settings.title} />
      <List>
        <LockAfterRow />
        <CareRow />
      </List>
      <SectionHeader title={PLUGIN_WORDS.title} />
      <PluginsPart {...props} />
      <SectionHeader title={copy.settings.app} />
      <List>
        <ListRow title={copy.settings.version} sub={__APP_VERSION__} />
      </List>
    </>
  );
}

function PluginsPart({ scenario, switchIn }: PluginsProps) {
  const [failed, setFailed] = useState(scenario === "error");
  if (scenario === "loading")
    return <EmptyState kind="loading" size="sm" what={PLUGIN_WORDS.what} />;
  if (failed)
    return (
      <EmptyState
        kind="error"
        size="sm"
        what={PLUGIN_WORDS.what}
        onRetry={() => setFailed(false)}
      />
    );
  if (scenario === "offline")
    return (
      <EmptyState
        kind="offline"
        size="sm"
        title={PLUGIN_WORDS.offlineTitle}
        body={PLUGIN_WORDS.offlineBody}
      />
    );
  if (scenario === "empty")
    return <EmptyState size="sm" title={PLUGIN_WORDS.emptyTitle} body={PLUGIN_WORDS.emptyBody} />;
  return <PluginList start={PLUGIN_SAMPLES[scenario]} switchIn={switchIn} />;
}

function PluginList({ start, switchIn }: { start: PluginSample[]; switchIn: SwitchPlace }) {
  const [plugins, setPlugins] = useState(start);
  const [openName, setOpenName] = useState<string | null>(null);

  function change(next: PluginSample) {
    setPlugins(plugins.map((p) => (p.name === next.name ? next : p)));
  }

  function toggle(plugin: PluginSample) {
    change({ ...plugin, on: !plugin.on });
    if (plugin.on) toast(PLUGIN_WORDS.isOff(plugin.title));
    else setOpenName(plugin.name);
  }

  return (
    <>
      <List label={PLUGIN_WORDS.title}>
        {plugins.flatMap((plugin) =>
          switchIn === "row"
            ? switchRows(
                plugin,
                () => toggle(plugin),
                () => setOpenName(plugin.name),
              )
            : [
                <ListRow
                  key={plugin.name}
                  title={plugin.title}
                  sub={statusLine(pluginStatus(plugin))}
                  chevron
                  onClick={() => setOpenName(plugin.name)}
                />,
              ],
        )}
      </List>
      <PluginSetupSheet
        plugin={plugins.find((p) => p.name === openName)}
        withSwitch={switchIn === "sheet"}
        onChange={change}
        onClose={() => setOpenName(null)}
      />
    </>
  );
}

function switchRows(plugin: PluginSample, onToggle: () => void, onSetUp: () => void) {
  const labelId = `plugin-${plugin.name}`;
  const rows = [
    <ListRow
      key={plugin.name}
      title={<span id={labelId}>{plugin.title}</span>}
      sub={statusLine(pluginStatus(plugin))}
      end={<Switch on={plugin.on} labelledBy={labelId} onToggle={onToggle} />}
    />,
  ];
  if (plugin.on)
    rows.push(
      <ListRow
        key={`${plugin.name}-setup`}
        title={PLUGIN_WORDS.setUp(plugin.title)}
        chevron
        onClick={onSetUp}
      />,
    );
  return rows;
}
