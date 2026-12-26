import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdirSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadPlugins, checkManifest, readPluginSaved, type PluginSaved } from "../src/plugins/plugins.ts";
import { pluginState } from "../src/plugins/plugin-state.ts";

function freshConfig(): string {
  const dir = mkdtempSync(join(tmpdir(), "brain-plugins-"));
  process.env.BRAIN_CONFIG = dir;
  return dir;
}

function writePluginJson(dir: string, name: string, manifest: Record<string, unknown>): void {
  const pluginDir = join(dir, "plugins", name);
  mkdirSync(pluginDir, { recursive: true });
  writeFileSync(join(pluginDir, "plugin.json"), JSON.stringify(manifest));
}

test("a fake plugin in the custom folder shows up", () => {
  const dir = freshConfig();
  writePluginJson(dir, "garden-log", {
    name: "garden-log",
    title: "Garden log",
    does: "Log garden notes.",
    setup: [],
    state: "check",
    version: 1,
  });
  const plugins = loadPlugins();
  assert.ok(plugins.some((p) => p.name === "garden-log"));
});

test("a custom calendar does not replace the built-in one", () => {
  const dir = freshConfig();
  writePluginJson(dir, "calendar", {
    name: "calendar",
    title: "Custom calendar",
    does: "Custom.",
    setup: [],
    state: "check",
    version: 1,
  });
  const plugins = loadPlugins();
  const cal = plugins.find((p) => p.name === "calendar");
  assert.strictEqual(cal?.title, "Calendar feed");
});

test("a plugin with no title is skipped and the built-in ones load", () => {
  const dir = freshConfig();
  writePluginJson(dir, "broken", {
    name: "broken",
    does: "No title.",
    setup: [],
    state: "check",
    version: 1,
  });
  const plugins = loadPlugins();
  assert.strictEqual(plugins.length, 2);
  assert.strictEqual(plugins[0].name, "calendar");
  assert.strictEqual(plugins[1].name, "hex");
});

test("checkManifest throws on invalid kind", () => {
  assert.throws(
    () => checkManifest({
      name: "test",
      title: "Test",
      does: "Does stuff.",
      setup: [{ key: "x", label: "X", kind: "colour", help: "Help." }],
      state: "check",
      version: 1,
    }),
    /kind/,
  );
});

test("a broken plugins.json reads as empty", () => {
  const dir = freshConfig();
  writeFileSync(join(dir, "plugins.json"), "not json");
  assert.deepStrictEqual(readPluginSaved(), {});
});

const plugins = loadPlugins();
const hex = plugins.find((p) => p.name === "hex")!;
const cases: Array<{ name: string; saved: PluginSaved | undefined; expected: { name: string; state: string; fix?: string } }> = [
  {
    name: "no saved entry returns off",
    saved: undefined,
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
