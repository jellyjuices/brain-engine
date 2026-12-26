import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { mkdirSync, mkdtempSync, writeFileSync, existsSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { apiFor } from "./api-helpers.ts";
import { savedPlugins, copyValue } from "../src/plugins/plugin-values.ts";
import { pluginOn } from "../src/plugins/plugin-state.ts";
import { TEST_CONFIG } from "./fixture.ts";

function config(t: TestContext, files: Record<string, string>): void {
  const dir = mkdtempSync(join(tmpdir(), "brain-config-"));
  for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, name), text);
  process.env.BRAIN_CONFIG = dir;
  t.after(() => {
    process.env.BRAIN_CONFIG = TEST_CONFIG;
  });
}

const TOKEN = "c".repeat(40);
const WEB_ENV = `APP_HOST=brain.example.com\nCAL_TOKEN=${TOKEN}\n`;

test("no files gives empty savedPlugins and pluginOff for calendar", (t) => {
  config(t, {});
  assert.deepEqual(savedPlugins(), {});
  assert.equal(pluginOn("calendar"), false);
});

test("web.env with APP_HOST and 40-char CAL_TOKEN starts calendar on", (t) => {
  config(t, { "web.env": WEB_ENV });
  const calendar = savedPlugins().calendar;
  assert.deepEqual([calendar?.on, calendar?.setup, pluginOn("calendar")], [true, {}, true]);
  assert.equal(copyValue("calendar", "feed_url", calendar), `https://brain.example.com/cal/${TOKEN}.ics`);
});

test("CAL_TOKEN shorter than 32 chars gives no calendar entry", (t) => {
  config(t, { "web.env": "CAL_TOKEN=short\n" });
  assert.equal(savedPlugins().calendar, undefined);
  assert.equal(copyValue("calendar", "feed_url", undefined), undefined);
});

test("env with BRAIN_URL starts hex on with that brain_url", (t) => {
  config(t, { env: "BRAIN_URL=http://127.0.0.1:8787\n" });
  const hex = savedPlugins().hex;
  assert.deepEqual([hex?.on, hex?.setup.brain_url], [true, "http://127.0.0.1:8787"]);
  assert.match(copyValue("hex", "script_line", hex)!, /^BRAIN_URL=http:\/\/127\.0\.0\.1:8787 bash .+\/ops\/scripts\/hex-to-brain\.sh$/);
});

test("plugins.json with calendar off keeps it off despite good CAL_TOKEN", (t) => {
  config(t, { "web.env": WEB_ENV, "plugins.json": JSON.stringify({ calendar: { on: false, setup: {} } }) });
  assert.deepEqual([savedPlugins().calendar?.on, pluginOn("calendar")], [false, false]);
});

test("GET /api/plugins as owner shows calendar feed_url value", async (t) => {
  config(t, { "web.env": WEB_ENV });
  const api = await apiFor(t);
  const r = await api.call("GET", "/api/plugins");
  assert.equal(r.status, 200);
  const cal = r.data.plugins.find((p: { name: string }) => p.name === "calendar");
  assert.equal(cal.setup.find((s: { key: string }) => s.key === "feed_url").value, `https://brain.example.com/cal/${TOKEN}.ics`);
});

test("GET with no APP_HOST says the calendar link cannot be made and sends no token", async (t) => {
  config(t, { "web.env": `CAL_TOKEN=${TOKEN}\n` });
  const api = await apiFor(t);
  const r = await api.call("GET", "/api/plugins");
  const cal = r.data.plugins.find((p: { name: string }) => p.name === "calendar");
  assert.deepEqual([cal.setup[0].unavailable, cal.setup[0].value], [true, undefined]);
  assert.ok(!JSON.stringify(r.data).includes(TOKEN));
});

test("GET gives each new manifest field, and a manifest with none answers as before", async (t) => {
  const svg = "<svg/>";
  const words = { reads: "R", changes: "C", needs: "N", now: "W", stops: "S", safe: "F" };
  const field = { key: "line", label: "Line", kind: "copy", help: "H." };
  const base = { does: "Test.", state: "check", version: 1 };
  const full = { ...base, ...words, name: "full", title: "Full", icon: "i.svg", setup: [{ ...field, to: "T", caution: "A" }] };
  const bare = { ...base, name: "bare", title: "Bare", setup: [] };
  config(t, {});
  for (const manifest of [full, bare]) {
    const dir = join(process.env.BRAIN_CONFIG!, "plugins", manifest.name);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "plugin.json"), JSON.stringify(manifest));
    writeFileSync(join(dir, "i.svg"), svg);
  }
  const api = await apiFor(t);
  const { plugins } = (await api.call("GET", "/api/plugins")).data;
  const answer = (name: string) => plugins.find((p: { name: string }) => p.name === name);
  const off = { does: "Test.", state: "off", fix: "Connect it in Settings.", on: false };
  assert.deepEqual(answer("full"), { ...off, ...words, name: "full", title: "Full", icon: svg, setup: [{ ...field, to: "T", caution: "A", unavailable: true }] });
  assert.deepEqual(answer("bare"), { ...off, name: "bare", title: "Bare", setup: [] });
});

test("PUT on hex with setup returns on, and GET shows the same", async (t) => {
  const api = await apiFor(t);
  const first = (await api.call("GET", "/api/plugins")).data.plugins;
  assert.deepEqual(first.map((p: { name: string; state: string; on: boolean }) => [p.name, p.state, p.on]), [
    ["calendar", "off", false],
    ["figma", "planned", false],
    ["google", "planned", false],
    ["hex", "off", false],
    ["slack", "planned", false],
  ]);

  const put = await api.call("PUT", "/api/plugins", {
    name: "hex",
    on: true,
    setup: { brain_url: "http://127.0.0.1:8787" },
  });

  assert.equal(put.status, 200);
  assert.equal(put.data.plugins[0].state, "on");
  assert.equal(put.data.plugins[0].on, true);
  assert.equal((await api.call("PUT", "/api/plugins", { name: "google", on: true })).status, 400);

  const get = await api.call("GET", "/api/plugins");

  assert.equal(get.status, 200);
  const hex = get.data.plugins.find((p: { name: string }) => p.name === "hex");
  assert.equal(hex.state, "on");
  assert.equal(hex.on, true);
});

test("PUT refuses a secret value and keeps it out of plugins.json", async (t) => {
  const api = await apiFor(t);
  const dir = join(TEST_CONFIG, "plugins", "vault");
  mkdirSync(dir, { recursive: true });
  const field = { key: "api_key", label: "Key", kind: "secret", help: "The key." };
  const manifest = {
    name: "vault",
    title: "Vault",
    does: "Test.",
    setup: [field],
    state: "check",
    version: 1,
  };
  writeFileSync(join(dir, "plugin.json"), JSON.stringify(manifest));

  const r = await api.call("PUT", "/api/plugins", { name: "vault", setup: { api_key: "s3cret" } });

  assert.equal(r.status, 400);
  const file = join(TEST_CONFIG, "plugins.json");
  assert.ok(!existsSync(file) || !readFileSync(file, "utf8").includes("s3cret"));
});

test("PUT refuses an unknown plugin, an unknown setup key and an on that is not a boolean", async (t) => {
  const api = await apiFor(t);
  const put = async (body: unknown) => (await api.call("PUT", "/api/plugins", body)).status;
  assert.deepEqual(
    [await put({ name: "garden-log", on: true }), await put({ name: "hex", setup: { colour: "red" } }), await put({ name: "hex", on: "yes" })],
    [404, 400, 400],
  );
});

const VALID_LOOK = {
  version: 1,
  brand: { name: "Ottilie", glyph: "lobes", lookName: "Honey Butter Oats" },
  palette: { accent: { hue: 62, chroma: 1.3 }, neutralHue: 62 },
  radius: { step: 1 },
  shape: { set: "polygons", softness: 2 },
  type: { display: "barlow-condensed" },
  mode: "dark",
};

test("the look starts empty, keeps a good pack, refuses a bad one and one undo takes it off", async (t) => {
  const api = await apiFor(t);
  const look = async () => (await api.call("GET", "/api/look")).data.look;
  assert.equal(await look(), null);
  assert.equal((await api.call("PUT", "/api/look", { ...VALID_LOOK, radius: { step: 9 } })).status, 400);
  assert.equal(await look(), null);
  assert.deepEqual((await api.call("PUT", "/api/look", VALID_LOOK)).data.look, VALID_LOOK);
  assert.deepEqual(await look(), VALID_LOOK);
  assert.equal((await api.call("POST", "/api/undo")).status, 200);
  assert.equal(await look(), null);
});
