import type { PluginChange } from "@/lib/sync/plugins-api.ts";
import { isBadAddress } from "@/screens/settings/plugins/plugin-steps.ts";
import { LINES, type MockPlugin } from "./plugins-data.ts";

function stateOf({ state, on, setup, oldLine }: MockPlugin): MockPlugin["state"] {
  if (state === "planned") return state;
  if (!on) return "off";
  const isBad = setup.some(
    ({ key, kind, value = "" }) => kind === "text" && isBadAddress(key, value),
  );
  return oldLine || isBad ? "broken" : "on";
}

export function settled(plugin: MockPlugin): MockPlugin {
  const address = plugin.setup.find(({ key }) => key === "brain_url")?.value;
  const setup = plugin.setup.map((field) => {
    const line = LINES[field.key];
    return line ? { ...field, value: line(address) } : field;
  });
  return { ...plugin, setup, state: stateOf(plugin) };
}

export function changed(plugin: MockPlugin, change: PluginChange): MockPlugin {
  const { on = plugin.on, setup: typed = {}, copied } = change;
  const setup = plugin.setup.map((field) => {
    const value = typed[field.key];
    if (value === undefined) return field;
    return field.kind === "secret" ? { ...field, saved: true } : { ...field, value };
  });
  const movesLine = plugin.on && "brain_url" in typed;
  return settled({ ...plugin, on, setup, oldLine: !copied && (movesLine || plugin.oldLine) });
}
