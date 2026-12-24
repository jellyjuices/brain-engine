import { useState } from "react";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { Switch } from "@/components/switch/switch.tsx";
import { copy } from "@/content/index.ts";
import {
  emptyField,
  PLUGIN_SETS,
  PLUGIN_WORDS,
  pluginStatus,
  type MockPlugin,
} from "./plugins-data.ts";
import { PluginSheet } from "./plugins-sheet.tsx";
import styles from "./plugins-mock.module.css";

function needsSetup(plugin: MockPlugin): boolean {
  const copies = plugin.setup.some((field) => field.kind === "copy");
  return !!emptyField(plugin) || (copies && !plugin.copied);
}

function PluginRow({
  plugin,
  onOpen,
  onToggle,
}: {
  plugin: MockPlugin;
  onOpen: () => void;
  onToggle: () => void;
}) {
  const { state, fix } = pluginStatus(plugin);
  const labelId = `plugin-${plugin.name}`;
  return (
    <div className={styles.pluginRow}>
      <ListRow
        title={<span id={labelId}>{plugin.title}</span>}
        sub={`${PLUGIN_WORDS.states[state]} · ${fix ?? plugin.does}`}
        chevron
        onClick={onOpen}
      />
      <Switch on={plugin.on} labelledBy={labelId} onToggle={onToggle} />
    </div>
  );
}

function PluginList({ start }: { start: MockPlugin[] }) {
  const [plugins, setPlugins] = useState(start);
  const [openName, setOpenName] = useState<string | null>(null);
  const open = plugins.find((plugin) => plugin.name === openName);

  function change(next: MockPlugin) {
    setPlugins(plugins.map((plugin) => (plugin.name === next.name ? next : plugin)));
  }

  function toggle(plugin: MockPlugin) {
    const next = { ...plugin, on: !plugin.on };
    change(next);
    if (next.on && needsSetup(next)) setOpenName(next.name);
  }

  return (
    <>
      <List label={PLUGIN_WORDS.title}>
        {plugins.map((plugin) => (
          <PluginRow
            key={plugin.name}
            plugin={plugin}
            onOpen={() => setOpenName(plugin.name)}
            onToggle={() => toggle(plugin)}
          />
        ))}
      </List>
      {open && <PluginSheet plugin={open} onChange={change} onClose={() => setOpenName(null)} />}
    </>
  );
}

function PluginBody({ view }: { view: string }) {
  if (view === "loading")
    return (
      <List>
        <ListRow title={copy.states.loading(PLUGIN_WORDS.what)} busy />
      </List>
    );
  if (view === "offline")
    return (
      <List>
        <ListRow title={copy.states.offlineTitle} sub={PLUGIN_WORDS.offline} />
      </List>
    );
  return <PluginList start={PLUGIN_SETS[view] ?? []} />;
}

export function PluginsGroup({ view }: { view: string }) {
  return (
    <section>
      <SectionHeader title={PLUGIN_WORDS.title} />
      <PluginBody view={view} />
    </section>
  );
}
