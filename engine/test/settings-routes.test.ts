import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { mkdirSync, mkdtempSync, writeFileSync, existsSync, readFileSync, statSync } from "node:fs";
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
  const words = { reads: "R", changes: "C", needs: "N", connect: "K", now: "W", stops: "S", safe: "F" };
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

test("a custom plugin's line to copy is made from its typed value and its folder, and waits for that value", async (t) => {
  config(t, {});
  const dir = join(process.env.BRAIN_CONFIG!, "plugins", "saved-articles");
  mkdirSync(dir, { recursive: true });
  const setup = [
    { key: "list_url", label: "Reading list address", kind: "text", help: "It starts with https://." },
    { key: "run_line", label: "Line for your reading app", kind: "copy", line: "LIST={list_url} bash {folder}/pull.sh", help: "Paste it." },
  ];
  writeFileSync(join(dir, "plugin.json"), JSON.stringify({ name: "saved-articles", title: "Saved articles", does: "Adds articles.", state: "check", version: 1, setup }));
  const api = await apiFor(t);
  const line = async () => (await api.call("GET", "/api/plugins")).data.plugins.find((p: { name: string }) => p.name === "saved-articles").setup[1];
  const before = await line();

  await api.call("PUT", "/api/plugins", { name: "saved-articles", setup: { list_url: "https://read.example.com/list" } });

  assert.deepEqual([before.unavailable, (await line()).value], [true, `LIST=https://read.example.com/list bash ${dir}/pull.sh`]);
});

test("the Hex address starts as the home server address until the owner saves another", async (t) => {
  const api = await apiFor(t);
  const address = async () => (await api.call("GET", "/api/plugins")).data.plugins.find((p: { name: string }) => p.name === "hex").setup[0].value;
  const before = await address();

  await api.call("PUT", "/api/plugins", { name: "hex", setup: { brain_url: "http://192.168.1.20:8787" } });

  assert.deepEqual([before, await address()], ["http://127.0.0.1:8787", "http://192.168.1.20:8787"]);
});

test("PUT on hex with setup returns on, and GET shows the same", async (t) => {
  const api = await apiFor(t);
  const first = (await api.call("GET", "/api/plugins")).data.plugins;
  assert.deepEqual(first.map((p: { name: string; state: string; on: boolean }) => [p.name, p.state, p.on]), [
    ["calendar", "off", false],
    ["figma", "off", false],
    ["google", "off", false],
    ["hex", "off", false],
    ["slack", "off", false],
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

test("a key is saved, changed and cleared, and is never in an answer, plugins.json or the log", async (t) => {
  config(t, {});
  const api = await apiFor(t);
  const dir = join(process.env.BRAIN_CONFIG!, "plugins", "vault");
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

  const file = join(process.env.BRAIN_CONFIG!, "plugin-vault-api_key");
  const answers: unknown[] = [];
  const send = async (key: string) => {
    const r = await api.call("PUT", "/api/plugins", { name: "vault", on: true, setup: { api_key: key } });
    const read = await api.call("GET", "/api/plugins");
    answers.push(r.data, read.data);
    const vault = read.data.plugins.find((p: { name: string }) => p.name === "vault");
    return [r.status, vault.state, vault.setup[0].saved ?? false];
  };

  assert.deepEqual(await send("first-key"), [200, "on", true]);
  assert.deepEqual([readFileSync(file, "utf8"), statSync(file).mode & 0o777], ["first-key", 0o600]);
  assert.deepEqual(await send("second-key"), [200, "on", true]);
  assert.equal(readFileSync(file, "utf8"), "second-key");
  const stored = [join(process.env.BRAIN_CONFIG!, "plugins.json"), join(api.root, ".log.jsonl")]
    .map((path) => (existsSync(path) ? readFileSync(path, "utf8") : ""));
  assert.doesNotMatch(JSON.stringify([answers, stored]), /first-key|second-key/);
  assert.deepEqual(await send(""), [200, "not set up", false]);
  assert.equal(existsSync(file), false);
});

test("a changed address makes the copied line old until it is copied again, and the plugin still counts as on", async (t) => {
  config(t, {});
  const api = await apiFor(t);
  const put = async (body: object) => {
    const r = await api.call("PUT", "/api/plugins", { name: "hex", ...body });
    return [r.data.plugins[0].state, r.data.plugins[0].fix];
  };

  assert.deepEqual(await put({ on: true, setup: { brain_url: "http://one.example" } }), ["on", undefined]);
  assert.deepEqual(await put({ setup: { brain_url: "http://two.example" } }), ["on", undefined]);
  await put({ copied: "script_line" });
  assert.deepEqual(await put({ setup: { brain_url: "http://three.example" } }), ["broken", "Line for Hex changed. Copy it again."]);
  assert.equal(pluginOn("hex"), true);
  assert.deepEqual(await put({ copied: "script_line" }), ["on", undefined]);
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
