import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { type Api, apiFor, TOKEN } from "./api-helpers.ts";
import { helperOff, helperOn, MODEL } from "./helper-fake.ts";
import { markCall } from "../src/agent/last-call.ts";
import { saveApp } from "../src/agent/linked.ts";
import { writeLook } from "../src/core/look.ts";
import { FIRST } from "../src/interface/mcp/groups.ts";
import { issueAgentToken } from "../src/interface/server-agent.ts";
import { LOCAL_COOKIE, localSecret } from "../src/interface/server-auth.ts";

const COOKIE = { Cookie: `${LOCAL_COOKIE}=${localSecret(TOKEN)}` };
const FILE = "/api/agent/claude-file";

async function openedFile(api: Api): Promise<{ folder: string; manifest: any }> {
  const res = await fetch(api.base + FILE, { headers: COOKIE });
  const { name, file } = (await res.json()) as { name: string; file: string };
  const folder = mkdtempSync(join(tmpdir(), "brain-claude-"));
  writeFileSync(join(folder, name), Buffer.from(file, "base64"));
  const unzip = spawnSync("unzip", ["-q", name], { cwd: folder, encoding: "utf8" });
  assert.deepEqual([name, unzip.status, unzip.stderr], ["brain.mcpb", 0, ""]);
  return { folder, manifest: JSON.parse(readFileSync(join(folder, "manifest.json"), "utf8")) };
}

async function claudeApp(t: TestContext, api: Api, token: string) {
  const { folder, manifest } = await openedFile(api);
  const { args, env } = manifest.server.mcp_config;
  const values: Record<string, string> = { "${user_config.address}": `${api.base}/mcp`, "${user_config.token}": token };
  const filled = Object.fromEntries(Object.entries(env as Record<string, string>).map(([key, value]) => [key, values[value]]));
  const child = spawn(process.execPath, [args[0].replace("${__dirname}", folder)], { env: filled });
  t.after(() => child.kill());
  let errors = "";
  child.stderr.on("data", (chunk) => (errors += String(chunk)));
  const lines = createInterface({ input: child.stdout })[Symbol.asyncIterator]();
  const send = (message: object) => child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", ...message })}\n`);
  const ask = async (message: object) => (send(message), JSON.parse((await lines.next()).value as string));
  return { send, ask, errors: () => errors };
}

test("the linked agent is a local model first, then the app that was picked, and shows no token", async (t) => {
  const api = await apiFor(t);
  const read = async () => (await api.call("GET", "/api/agent")).data;
  helperOff();
  assert.deepEqual(await read(), { kind: "none", name: null, has_token: false, last_call: null });
  saveApp("other");
  assert.deepEqual(await read(), { kind: "other", name: "Your AI app", has_token: false, last_call: null });
  saveApp("claude");
  const token = issueAgentToken(api.agentFile);
  assert.deepEqual(await read(), { kind: "claude", name: "Claude", has_token: true, last_call: null });
  helperOn("http://127.0.0.1:9");
  assert.deepEqual(await read(), { kind: "local", name: MODEL, has_token: true, last_call: null });
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-11-05T09:30:00Z") });
  markCall();
  assert.equal((await read()).last_call, "2026-11-05T09:30:00.000Z");
  assert.equal((await api.call("GET", "/api/agent", undefined, token)).status, 403);
});

test("the file for Claude opens only on the home server, has the name of the brain and holds no token", async (t) => {
  const api = await apiFor(t);
  const token = issueAgentToken(api.agentFile);
  assert.equal((await api.call("GET", FILE)).status, 403);
  writeLook(api.root, { version: 1, brand: { name: "Fern" } });
  const { folder, manifest } = await openedFile(api);
  assert.deepEqual([manifest.display_name, manifest.user_config.address.title, manifest.user_config.token.sensitive], ["Fern", "Address", true]);
  const all = readFileSync(join(folder, "brain.mcpb"), "utf8");
  assert.deepEqual([all.includes(token), all.includes(TOKEN), all.includes(api.root)], [false, false, false]);
});

test("the script passes each message to /mcp, and says what is wrong with a bad token and a stopped server", async (t) => {
  const api = await apiFor(t);
  const token = issueAgentToken(api.agentFile);
  const claude = await claudeApp(t, api, token);
  const start = await claude.ask({ id: 1, method: "initialize", params: { protocolVersion: "2025-11-25", capabilities: {}, clientInfo: { name: "claude", version: "1" } } });
  assert.equal(start.result.serverInfo.name, "brain");
  claude.send({ method: "notifications/initialized" });
  const list = await claude.ask({ id: 2, method: "tools/list" });
  assert.deepEqual([list.id, list.result.tools.length], [2, FIRST.length + 2]);
  const meta = { "io.modelcontextprotocol/protocolVersion": "2026-07-28", "io.modelcontextprotocol/clientCapabilities": {} };
  const found = await claude.ask({ id: "three", method: "tools/call", params: { name: "find", arguments: { q: "cedar" }, _meta: meta } });
  assert.match(found.result.content[0].text, /garden-shed/);

  const stranger = await claudeApp(t, api, "made-up-bad-token");
  const refused = await stranger.ask({ id: 4, method: "tools/list" });
  assert.deepEqual([refused.id, refused.error.message.slice(0, 37)], [4, "Your brain did not accept the token. "]);

  api.close();
  const stopped = await claude.ask({ id: 5, method: "tools/list" });
  assert.deepEqual([stopped.id, stopped.error.message.slice(0, 26)], [5, "Your brain did not answer."]);
  assert.deepEqual([claude.errors(), JSON.stringify([refused, stopped]).includes(token)], ["", false]);
});
