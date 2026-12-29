import { useState } from "react";
import type { Plugin, PluginChange } from "@/lib/sync/plugins-api.ts";
import { PLUGIN_SETS } from "./plugins-data.ts";
import { changed, settled } from "./plugins-steps.ts";

const WAIT_MS = 1600;

export function waited(): Promise<void> {
  return new Promise((done) => setTimeout(done, WAIT_MS));
}

export function usePlugins(view: string) {
  const [plugins, setPlugins] = useState(() => (PLUGIN_SETS[view] ?? []).map(settled));
  const [begun, setBegun] = useState<Record<string, number>>({});

  function reach(name: string, step: number) {
    setBegun((steps) => ({ ...steps, [name]: step }));
  }

  function finish(name: string) {
    setBegun(({ [name]: _done, ...others }) => others);
  }

  async function save(name: string, change: PluginChange): Promise<Plugin | undefined> {
    const plugin = plugins.find((one) => one.name === name);
    if (!plugin) return undefined;
    if (!change.copied) await waited();
    const next = changed(plugin, change);
    setPlugins((all) => all.map((one) => (one.name === name ? next : one)));
    return next;
  }

  return { view, plugins, begun, reach, finish, save };
}

export type SamplePlugins = ReturnType<typeof usePlugins>;
