import { test } from "node:test";
import assert from "node:assert/strict";
import type { PluginSaved } from "../src/plugins/plugins.ts";
import { pluginState } from "../src/plugins/plugin-state.ts";
import { loadPlugins } from "../src/plugins/plugins.ts";

const plugins = loadPlugins();
const hex = plugins.find((p) => p.name === "hex")!;

const cases: Array<{ name: string; saved: PluginSaved | undefined; expected: { name: string; state: string; fix?: string } }> = [
  {
    name: "no saved entry returns off",
    saved: undefined,
    expected: { name: "hex", state: "off", fix: "Turn it on in Settings." },
  },
  {
    name: "off plugin returns off",
    saved: { on: false, setup: {} },
    expected: { name: "hex", state: "off", fix: "Turn it on in Settings." },
  },
  {
    name: "on with no brain_url returns not set up",
    saved: { on: true, setup: {} },
    expected: { name: "hex", state: "not set up", fix: "Fill in Brain address." },
  },
  {
    name: "on with brain_url 127.0.0.1:8787 returns broken",
    saved: { on: true, setup: { brain_url: "127.0.0.1:8787" } },
    expected: { name: "hex", state: "broken", fix: "Brain address must start with http:// or https://." },
  },
  {
    name: "on with brain_url http://127.0.0.1:8787 returns on",
    saved: { on: true, setup: { brain_url: "http://127.0.0.1:8787" } },
    expected: { name: "hex", state: "on" },
  },
];

for (const c of cases) {
  test(c.name, () => {
    const result = pluginState(hex, c.saved);
    assert.deepStrictEqual(result, c.expected);
  });
}
