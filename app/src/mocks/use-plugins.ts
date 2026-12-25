import { useState } from "react";
import { PLUGIN_SETS, type MockPlugin } from "./plugins-data.ts";
import { isCopied, setupSteps } from "./plugins-steps.ts";

export function usePlugins(view: string) {
  const [plugins, setPlugins] = useState(PLUGIN_SETS[view] ?? []);
  const [begun, setBegun] = useState<Record<string, number>>({});

  function change(next: MockPlugin) {
    setPlugins((all) => all.map((plugin) => (plugin.name === next.name ? next : plugin)));
  }

  function reach(name: string, step: number) {
    setBegun((steps) => ({ ...steps, [name]: step }));
  }

  function saveValue(plugin: MockPlugin, key: string, value: string): MockPlugin {
    const staleCopy = plugin.staleCopy || (plugin.on && isCopied(plugin, key));
    const setup = plugin.setup.map((field) => (field.key === key ? { ...field, value } : field));
    const next = { ...plugin, setup, staleCopy };
    change(next);
    if (staleCopy)
      reach(
        plugin.name,
        setupSteps(plugin).findIndex(({ kind }) => kind === "copy"),
      );
    return next;
  }

  function connect(plugin: MockPlugin) {
    change({ ...plugin, on: true, staleCopy: false });
    setBegun(({ [plugin.name]: _done, ...others }) => others);
  }

  function disconnect(plugin: MockPlugin) {
    change({ ...plugin, on: false, staleCopy: false });
    setBegun(({ [plugin.name]: _done, ...others }) => others);
  }

  return { view, plugins, begun, reach, saveValue, connect, disconnect };
}

export type PluginBox = ReturnType<typeof usePlugins>;
