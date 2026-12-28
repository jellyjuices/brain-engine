import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { apiFor } from "./api-helpers.ts";
import { loadPlugins } from "../src/plugins/plugins.ts";
import { pluginValues, savedPlugins } from "../src/plugins/plugin-values.ts";
import { pluginOn, pluginParts } from "../src/plugins/plugin-state.ts";
import { issueAgentToken } from "../src/interface/server-agent.ts";

const CAL = "c".repeat(40);
const FEED_URL = `https://brain.example.com/cal/${CAL}.ics`;

function useConfig(t: TestContext, files: Record<string, string> = {}): string {
  const config = mkdtempSync(join(tmpdir(), "brain-config-"));
  const before = process.env.BRAIN_CONFIG;
  process.env.BRAIN_CONFIG = config;
  t.after(() => {
    process.env.BRAIN_CONFIG = before;
  });
  Object.entries(files).forEach(([name, text]) => writeFileSync(join(config, name), text));
  return config;
}

function valuesOf(name: string) {
  const manifest = loadPlugins().find((p) => p.name === name)!;
  return pluginValues(manifest, savedPlugins()[name]);
}

function addPlugin(config: string, manifest: { name: string } & Record<string, unknown>): void {
  const dir = join(config, "plugins", manifest.name);
  mkdirSync(dir, { recursive: true });
  const base = { title: "Test", does: "Test.", setup: [], state: "check", version: 1 };
  writeFileSync(join(dir, "plugin.json"), JSON.stringify({ ...base, ...manifest }));
}

const named = (plugins: { name: string }[], name: string): any =>
  plugins.find((p) => p.name === name);
const valueOf = (plugin: { setup: { key: string; value?: string }[] }, key: string) =>
  plugin.setup.find((s) => s.key === key)!.value;

const webEnv = `APP_HOST=brain.example.com\nCAL_TOKEN=${CAL}\n`;

test("no files gives no saved plugins and the calendar off", (t) => {
  useConfig(t);
  assert.deepEqual(savedPlugins(), {});
  assert.equal(pluginOn("calendar"), false);
});

test("APP_HOST and a long CAL_TOKEN start the calendar on, with its link", (t) => {
  useConfig(t, { "web.env": webEnv });
  assert.deepEqual(savedPlugins().calendar, { on: true, setup: {} });
  assert.equal(pluginOn("calendar"), true);
  assert.equal(valuesOf("calendar").feed_url, FEED_URL);
});

test("a CAL_TOKEN shorter than 32 characters starts nothing", (t) => {
  useConfig(t, { "web.env": "APP_HOST=brain.example.com\nCAL_TOKEN=short\n" });
  assert.equal(savedPlugins().calendar, undefined);
  assert.equal(valuesOf("calendar").feed_url, undefined);
});

test("BRAIN_URL in env starts Hex on with that address and its line", (t) => {
  useConfig(t, { env: "BRAIN_URL=http://127.0.0.1:8787\n" });
  assert.deepEqual(savedPlugins().hex, {
    on: true,
    setup: { brain_url: "http://127.0.0.1:8787" },
  });
  assert.match(
    valuesOf("hex").script_line!,
    /^BRAIN_URL=http:\/\/127\.0\.0\.1:8787 bash .+\/ops\/scripts\/hex-to-brain\.sh$/,
  );
});

test("the Hex line quotes an address the shell would split", (t) => {
  useConfig(t, { env: "BRAIN_URL='http://127.0.0.1:8787/;echo it'\n" });
  assert.match(valuesOf("hex").script_line!, /^BRAIN_URL='http:\/\/127\.0\.0\.1:8787\/;echo it' bash /);
});

test("plugins.json keeps the calendar off despite a good CAL_TOKEN", (t) => {
  const off = { calendar: { on: false, setup: {} } };
  useConfig(t, { "web.env": webEnv, "plugins.json": JSON.stringify(off) });
  assert.equal(pluginOn("calendar"), false);
});

test("a calendar turned on with no link to copy is not set up", (t) => {
  const on = { calendar: { on: true, setup: {} } };
  useConfig(t, { "plugins.json": JSON.stringify(on) });
  const part = named(pluginParts(), "plugin calendar");
  assert.equal(part.state, "not set");
  assert.match(part.fix, /^Feed URL is not ready yet\./);
});

test("the owner sees the copy values", async (t) => {
  useConfig(t, { "web.env": webEnv });
  const api = await apiFor(t);
  const { data } = await api.call("GET", "/api/plugins");
  assert.equal(valueOf(named(data.plugins, "calendar"), "feed_url"), FEED_URL);
});

test("an agent sees each state and no value at all", async (t) => {
  useConfig(t, { "web.env": webEnv, env: "BRAIN_URL=http://127.0.0.1:8787\n" });
  const api = await apiFor(t);
  const { status, data } = await api.call("GET", "/api/plugins", undefined, issueAgentToken(api.agentFile));
  assert.equal(status, 200);
  assert.equal(named(data.plugins, "calendar").state, "on");
  assert.doesNotMatch(JSON.stringify(data), new RegExp(CAL));
  assert.doesNotMatch(JSON.stringify(data), /"value"/);
});

test("PUT refuses a value the engine makes", async (t) => {
  const config = useConfig(t, { "web.env": webEnv });
  const api = await apiFor(t);
  const setup = { feed_url: FEED_URL };
  assert.equal((await api.call("PUT", "/api/plugins", { name: "calendar", setup })).status, 400);
  assert.equal((await api.call("PUT", "/api/plugins", { name: "calendar", on: true })).status, 200);
  assert.doesNotMatch(readFileSync(join(config, "plugins.json"), "utf8"), new RegExp(CAL));
});

test("a custom plugin gets its copy value and its secret state with no code change", async (t) => {
  const config = useConfig(t, { env: "GARDEN_KEY=s3cret-key\n" });
  addPlugin(config, {
    name: "garden-log",
    setup: [
      { key: "bed", label: "Bed", kind: "text", help: "The bed." },
      { key: "GARDEN_KEY", label: "Key", kind: "secret", help: "The key." },
      { key: "line", label: "Line", kind: "copy", help: "Copy it.", value: "log {bed}" },
    ],
    config: [{ key: "GARDEN_KEY", file: "env" }],
  });
  const api = await apiFor(t);
  const setup = { bed: "north" };
  const { data } = await api.call("PUT", "/api/plugins", { name: "garden-log", on: true, setup });
  assert.equal(data.plugins[0].state, "on");
  assert.equal(valueOf(data.plugins[0], "line"), "log north");
  assert.doesNotMatch(JSON.stringify(data), /s3cret-key/);
  assert.equal(named(pluginParts(), "plugin garden-log").state, "set");
});

test("a plugin that names another config file is left out", (t) => {
  const config = useConfig(t);
  addPlugin(config, { name: "nosy", config: [{ key: "RELAY_TOKEN", file: "relay.env" }] });
  assert.equal(named(loadPlugins(), "nosy"), undefined);
});
