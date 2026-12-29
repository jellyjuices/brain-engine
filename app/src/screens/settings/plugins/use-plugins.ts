import { useEffect, useRef, useState } from "react";
import { sendPlugin } from "@/lib/flows/plugins/plugins-flow.ts";
import { onStoreChange } from "@/lib/storage/store.ts";
import type { Loaded } from "@/lib/sync/loaded.ts";
import { faultsOf, fetchPlugins, type Plugin, type PluginChange } from "@/lib/sync/plugins-api.ts";

let keptSteps: Record<string, number> = {};

function useBegun() {
  const [begun, setBegun] = useState(keptSteps);

  function keep(next: Record<string, number>) {
    keptSteps = next;
    setBegun(next);
  }

  function reach(name: string, step: number) {
    keep({ ...keptSteps, [name]: step });
  }

  function finish(name: string) {
    const { [name]: _done, ...others } = keptSteps;
    keep(others);
  }

  return { begun, reach, finish };
}

export function usePlugins(connection: string) {
  const [loaded, setLoaded] = useState<Loaded<Plugin[]>>({ kind: "loading" });
  const newest = useRef(0);
  const steps = useBegun();

  async function load(): Promise<Loaded<Plugin[]>> {
    const turn = ++newest.current;
    const answer = await fetchPlugins();
    if (turn === newest.current)
      setLoaded((now) => (now.kind === "ready" && answer.kind !== "ready" ? now : answer));
    return answer;
  }

  useEffect(() => {
    void load();
    return onStoreChange(() => void load());
  }, [connection]);

  function put(changed: Plugin) {
    newest.current += 1;
    setLoaded((now) => {
      if (now.kind !== "ready") return now;
      const data = now.data.map((plugin) => (plugin.name === changed.name ? changed : plugin));
      return { kind: "ready", data };
    });
  }

  async function save(name: string, change: PluginChange): Promise<Plugin | undefined> {
    const changed = await sendPlugin(name, change);
    if (changed) put(changed);
    return changed;
  }

  const faults = loaded.kind === "ready" ? faultsOf(loaded.data) : [];
  return { loaded, faults, load, save, ...steps };
}

export type PluginsState = ReturnType<typeof usePlugins>;
export type PluginBox = Pick<PluginsState, "begun" | "reach" | "finish" | "save">;
