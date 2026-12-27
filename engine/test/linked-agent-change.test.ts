import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { type Api, apiFor, TOKEN } from "./api-helpers.ts";
import { TEST_CONFIG } from "./fixture.ts";
import { fakeHelper, good, helperOn, MODEL } from "./helper-fake.ts";
import { issueAgentToken } from "../src/interface/server-agent.ts";
import { LOCAL_COOKIE, localSecret } from "../src/interface/server-auth.ts";

const read = async (api: Api) => (await api.call("GET", "/api/agent")).data;
const envText = () => readFileSync(join(TEST_CONFIG, "env"), "utf8");

async function put(api: Api, body: object) {
  const headers = { "Content-Type": "application/json", Origin: api.base, Cookie: `${LOCAL_COOKIE}=${localSecret(TOKEN)}` };
  const res = await fetch(`${api.base}/api/agent`, { method: "PUT", headers, body: JSON.stringify(body) });
  return { status: res.status, data: await res.json() };
}

test("a change from local to Claude turns the helper off, and a change back checks and links the model as before", async (t) => {
  const api = await apiFor(t);
  const helper = await fakeHelper();
  t.after(helper.close);
  const token = issueAgentToken(api.agentFile);
  helperOn(helper.url);
  assert.deepEqual(await put(api, { kind: "claude" }), { status: 200, data: { kind: "claude", name: "Claude" } });
  assert.deepEqual([envText(), (await read(api)).kind, helper.seen.length], [`BRAIN_HELPER_MODEL=${MODEL}\n`, "claude", 0]);
  helper.replies.push(good({ ok: true }));
  assert.deepEqual(await put(api, { kind: "local", url: helper.url, model: "new-model" }), { status: 200, data: { kind: "local", name: "new-model" } });
  assert.deepEqual([envText(), helper.seen.map((seen) => seen.body.model)], [`BRAIN_HELPER_URL=${helper.url}\nBRAIN_HELPER_MODEL=new-model\n`, ["new-model"]]);
  assert.deepEqual([(await read(api)).kind, readFileSync(api.agentFile, "utf8").trim()], ["local", token]);
});

test("a good call to /mcp sets last_call, and a call with a bad token does not", async (t) => {
  const api = await apiFor(t);
  const list = { jsonrpc: "2.0", id: 1, method: "tools/list" };
  const token = issueAgentToken(api.agentFile);
  assert.equal((await api.call("POST", "/mcp", list, "made-up-bad-token")).status, 401);
  assert.equal((await read(api)).last_call, null);
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-11-05T09:30:00Z") });
  assert.equal((await api.call("POST", "/mcp", list, token)).status, 200);
  assert.equal((await read(api)).last_call, "2026-11-05T09:30:00.000Z");
});
