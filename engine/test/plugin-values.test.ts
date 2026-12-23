import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { apiFor } from "./api-helpers.ts";
import { savedPlugins, copyValue } from "../src/plugins/plugin-values.ts";
import { pluginOn } from "../src/plugins/plugin-state.ts";
import { issueAgentToken } from "../src/interface/server-agent.ts";

function makeConfig(): string {
  return mkdtempSync(join(tmpdir(), "brain-config-"));
}

function writeEnv(config: string, content: string): void {
  writeFileSync(join(config, "web.env"), content);
}

function writeEnvFile(config: string, content: string): void {
  writeFileSync(join(config, "env"), content);
}

function writePluginsJson(config: string, data: unknown): void {
  writeFileSync(join(config, "plugins.json"), JSON.stringify(data));
}

test("no files gives empty savedPlugins and pluginOff for calendar", async (t) => {
  const config = makeConfig();
  process.env.BRAIN_CONFIG = config;
  t.after(() => {
    delete process.env.BRAIN_CONFIG;
  });

  assert.deepEqual(savedPlugins(), {});
  assert.equal(pluginOn("calendar"), false);
});

test("web.env with APP_HOST and 40-char CAL_TOKEN starts calendar on", async (t) => {
  const config = makeConfig();
  process.env.BRAIN_CONFIG = config;
  t.after(() => {
    delete process.env.BRAIN_CONFIG;
  });

  const token = "c".repeat(40);
  writeEnv(config, `APP_HOST=brain.example.com\nCAL_TOKEN=${token}\n`);

  const saved = savedPlugins();
  assert.ok(saved.calendar);
  assert.equal(saved.calendar.on, true);
  assert.deepEqual(saved.calendar.setup, {});
  assert.equal(pluginOn("calendar"), true);

  const feedUrl = copyValue("calendar", "feed_url", saved.calendar);
  assert.equal(feedUrl, `https://brain.example.com/cal/${token}.ics`);
});

test("CAL_TOKEN shorter than 32 chars gives no calendar entry", async (t) => {
  const config = makeConfig();
  process.env.BRAIN_CONFIG = config;
  t.after(() => {
    delete process.env.BRAIN_CONFIG;
  });

  writeEnv(config, `CAL_TOKEN=short\n`);

  const saved = savedPlugins();
  assert.ok(!saved.calendar);
  assert.equal(copyValue("calendar", "feed_url", undefined), undefined);
});

test("env with BRAIN_URL starts hex on with that brain_url", async (t) => {
  const config = makeConfig();
  process.env.BRAIN_CONFIG = config;
  t.after(() => {
    delete process.env.BRAIN_CONFIG;
  });

  writeEnvFile(config, `BRAIN_URL=http://127.0.0.1:8787\n`);

  const saved = savedPlugins();
  assert.ok(saved.hex);
  assert.equal(saved.hex.on, true);
  assert.equal(saved.hex.setup.brain_url, "http://127.0.0.1:8787");

  const scriptLine = copyValue("hex", "script_line", saved.hex);
  assert.match(
    scriptLine!,
    /^BRAIN_URL=http:\/\/127\.0\.0\.1:8787 bash .+\/ops\/scripts\/hex-to-brain\.sh$/,
  );
});

test("plugins.json with calendar off keeps it off despite good CAL_TOKEN", async (t) => {
  const config = makeConfig();
  process.env.BRAIN_CONFIG = config;
  t.after(() => {
    delete process.env.BRAIN_CONFIG;
  });

  const token = "c".repeat(40);
  writeEnv(config, `APP_HOST=brain.example.com\nCAL_TOKEN=${token}\n`);
  writePluginsJson(config, { calendar: { on: false, setup: {} } });

  const saved = savedPlugins();
  assert.ok(saved.calendar);
  assert.equal(saved.calendar.on, false);
  assert.equal(pluginOn("calendar"), false);
});

test("GET /api/plugins as owner shows calendar feed_url value", async (t) => {
  const config = makeConfig();
  process.env.BRAIN_CONFIG = config;
  t.after(() => {
    delete process.env.BRAIN_CONFIG;
  });

  const token = "c".repeat(40);
  writeEnv(config, `APP_HOST=brain.example.com\nCAL_TOKEN=${token}\n`);

  const api = await apiFor(t);
  const r = await api.call("GET", "/api/plugins");
  assert.equal(r.status, 200);
  const cal = r.data.plugins.find((p: { name: string }) => p.name === "calendar");
  assert.ok(cal);
  const feedField = cal.setup.find((s: { key: string }) => s.key === "feed_url");
  assert.ok(feedField);
  assert.equal(feedField.value, `https://brain.example.com/cal/${token}.ics`);
});

test("GET /api/plugins as agent shows no value on feed_url", async (t) => {
  const config = makeConfig();
  process.env.BRAIN_CONFIG = config;
  t.after(() => {
    delete process.env.BRAIN_CONFIG;
  });

  const token = "c".repeat(40);
  writeEnv(config, `APP_HOST=brain.example.com\nCAL_TOKEN=${token}\n`);

  const api = await apiFor(t);
  const agentToken = issueAgentToken(api.agentFile);
  const r = await api.call("GET", "/api/plugins", undefined, agentToken);
  assert.equal(r.status, 200);
  const cal = r.data.plugins.find((p: { name: string }) => p.name === "calendar");
  assert.ok(cal);
  const feedField = cal.setup.find((s: { key: string }) => s.key === "feed_url");
  assert.ok(feedField);
  assert.equal(feedField.value, undefined);
});
