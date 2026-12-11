import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadPlugins, checkManifest, writePluginSaved, readPluginSaved, pluginDirs } from "../src/plugins/plugins.ts";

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

test("loadPlugins() returns built-in names with no custom folder", () => {
  freshConfig();
  const plugins = loadPlugins();
  assert.deepStrictEqual(plugins.map((p) => p.name), ["calendar", "hex"]);
});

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

test("a missing title is skipped and others still load", () => {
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

test("writePluginSaved and readPluginSaved round-trip", () => {
  freshConfig();
  const data = { hex: { on: true, setup: { brain_url: "http://127.0.0.1:8787" } } };
  writePluginSaved(data);
  assert.deepStrictEqual(readPluginSaved(), data);
});

test("a broken plugins.json reads as empty", () => {
  const dir = freshConfig();
  writeFileSync(join(dir, "plugins.json"), "not json");
  assert.deepStrictEqual(readPluginSaved(), {});
});

test("pluginDirs returns the built-in and config folders", () => {
  const dirs = pluginDirs();
  assert.ok(dirs.length >= 2);
  assert.ok(dirs[0].endsWith("src/plugins"));
});
