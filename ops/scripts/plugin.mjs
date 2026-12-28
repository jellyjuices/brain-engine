import { loadPlugins } from "../../engine/src/plugins/plugins.ts";
import { pluginState } from "../../engine/src/plugins/plugin-state.ts";
import {
  pluginValues,
  savedPlugins,
  savePlugin,
} from "../../engine/src/plugins/plugin-values.ts";

const USE = "Use: plugin.mjs state|on|off <name> [key=value ...], or plugin.mjs value <name> <key>";

const [action, name, ...rest] = process.argv.slice(2);
const manifest = loadPlugins().find((plugin) => plugin.name === name);

const pairs = () =>
  Object.fromEntries(
    rest.map((pair) => [pair.slice(0, pair.indexOf("=")), pair.slice(pair.indexOf("=") + 1)]),
  );

const ACTIONS = {
  state: () => pluginState(manifest, savedPlugins()[name]).state,
  value: () => pluginValues(manifest, savedPlugins()[name])[rest[0]] ?? "",
  on: () => pluginState(manifest, savePlugin(name, { on: true, setup: pairs() })).fix ?? "",
  off: () => {
    savePlugin(name, { on: false });
    return "";
  },
};

if (!manifest || !Object.hasOwn(ACTIONS, action)) {
  console.error(manifest ? USE : `No plugin named ${name}. ${USE}`);
  process.exit(1);
}
process.stdout.write(ACTIONS[action]());
