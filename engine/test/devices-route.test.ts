import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { join } from "node:path";
import { type Api, apiFor, TOKEN } from "./api-helpers.ts";
import { TEST_CONFIG } from "./fixture.ts";
import { issueAgentToken } from "../src/interface/server-agent.ts";
import { LOCAL_COOKIE, localSecret } from "../src/interface/server-auth.ts";

const RELAY_ENV = join(TEST_CONFIG, "relay.env");
const RELAY_TOKEN = "relay-4f9c2a7e1b";
const ID = "5b0c1f7e-3d52-4c1a-9a53-0d9d4c1f2a77";
const COOKIE = { Cookie: `${LOCAL_COOKIE}=${localSecret(TOKEN)}` };
const NO_ANSWER = { error: "Your brain did not answer online. Try again.", offline: true };

const CALLS: [string, string, object?][] = [
  ["GET", "/api/devices"],
  ["PATCH", `/api/devices/${ID}`, { name: "Kitchen tablet" }],
  ["DELETE", `/api/devices/${ID}`],
  ["POST", "/api/pair/code"],
  ["GET", "/api/pair/claims"],
  ["POST", `/api/pair/claims/${ID}`],
  ["DELETE", `/api/pair/claims/${ID}`],
];

process.env.BRAIN_RELAY_ENV = RELAY_ENV;

const goOnline = (url: string) => writeFileSync(RELAY_ENV, `RELAY_URL=${url}\nRELAY_TOKEN=${RELAY_TOKEN}\n`);

async function fakeWorker(t: TestContext, status: number, answer: string) {
  const seen: unknown[][] = [];
  const server = createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req) body += String(chunk);
    seen.push([req.method, req.url, req.headers["x-relay-token"], body]);
    res.writeHead(status).end(answer);
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  goOnline(url);
  return { seen, stop: () => (server.closeAllConnections(), once(server.close(), "close")) };
}

async function ask(api: Api, [method, path, body]: (typeof CALLS)[number], headers: Record<string, string> = COOKIE) {
  const res = await fetch(api.base + path, { method, headers: { Origin: api.base, ...headers }, body: body && JSON.stringify(body) });
  return [res.status, await res.json()];
}

const askAll = (api: Api, headers?: Record<string, string>) => Promise.all(CALLS.map((call) => ask(api, call, headers)));

test("each device route passes the call to the Worker with the relay token and gives its answer", async (t) => {
  const api = await apiFor(t);
  const { seen } = await fakeWorker(t, 200, `{"devices":[]}`);
  assert.deepEqual(await askAll(api), CALLS.map(() => [200, { devices: [] }]));
  assert.deepEqual(seen.sort(), [
    ["DELETE", `/relay/claims/${ID}`, RELAY_TOKEN, ""],
    ["DELETE", `/relay/devices/${ID}`, RELAY_TOKEN, ""],
    ["GET", "/relay/claims", RELAY_TOKEN, ""],
    ["GET", "/relay/devices", RELAY_TOKEN, ""],
    ["PATCH", `/relay/devices/${ID}`, RELAY_TOKEN, `{"name":"Kitchen tablet"}`],
    ["POST", "/api/pair/code", RELAY_TOKEN, ""],
    ["POST", `/relay/claims/${ID}`, RELAY_TOKEN, ""],
  ]);
});

test("the agent token and a call from the Worker get 403, and nothing goes to the Worker", async (t) => {
  const api = await apiFor(t);
  const { seen } = await fakeWorker(t, 200, "{}");
  const agent = await askAll(api, { Authorization: `Bearer ${issueAgentToken(api.agentFile)}` });
  const worker = await askAll(api, { Authorization: `Bearer ${TOKEN}` });
  assert.deepEqual([...agent, ...worker].map(([status]) => status), Array(CALLS.length * 2).fill(403));
  assert.deepEqual(seen, []);
});

test("a brain that is not online gives 409, and a Worker that does not answer gives offline", async (t) => {
  const api = await apiFor(t);
  rmSync(RELAY_ENV, { force: true });
  assert.deepEqual(await askAll(api), CALLS.map(() => [409, { error: "This brain is not online yet." }]));
  const { stop } = await fakeWorker(t, 200, "{}");
  await stop();
  assert.deepEqual(await askAll(api), CALLS.map(() => [503, NO_ANSWER]));
});

const ANSWERS: [string, number, string, number, object][] = [
  ["a refused relay token is not a locked app", 401, `{"error":"Relay token required"}`, 502, { error: "Your brain online did not accept the relay token. Run the setup again." }],
  ["an unknown device keeps the Worker's own words", 404, `{"error":"No such device"}`, 404, { error: "No such device" }],
  ["a Cloudflare error page counts as no answer", 530, "<html></html>", 503, NO_ANSWER],
];

for (const [title, status, answer, wantStatus, want] of ANSWERS)
  test(title, async (t) => {
    const api = await apiFor(t);
    await fakeWorker(t, status, answer);
    assert.deepEqual(await ask(api, CALLS[2]), [wantStatus, want]);
  });
