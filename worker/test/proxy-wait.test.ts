import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { proxyToMac, WAIT_LIMITS, type WaitLimits } from "../src/proxy.ts";
import { makeEnv } from "./helpers.ts";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

const SCALED: WaitLimits = { homeServerMs: 40, voiceMs: 300 };
const SLOW_ORIGIN_MS = 120;

function slowOrigin(delayMs: number) {
  globalThis.fetch = ((_url: string, init: RequestInit) =>
    new Promise<Response>((resolve, reject) => {
      const timer = setTimeout(() => resolve(Response.json({ text: "hello" })), delayMs);
      init.signal?.addEventListener("abort", () => {
        clearTimeout(timer);
        reject(init.signal?.reason);
      });
    })) as typeof fetch;
}

function proxy(method: string, path: string, limits: WaitLimits = SCALED) {
  const { env } = makeEnv({ MAC_ORIGIN: "https://mac.example.com", SERVER_TOKEN: "srv-token" });
  const request = new Request(`https://brain.test${path}`, {
    method,
    body: method === "POST" ? "wav" : undefined,
  });
  return proxyToMac(request, env, limits);
}

async function assertOffline(res: Response) {
  assert.equal(res.status, 503);
  assert.deepEqual(await res.json(), { error: "Your home server is offline", offline: true });
}

test("the wait limits are 8 s for the home server and 60 s for voice", () => {
  assert.deepEqual(WAIT_LIMITS, { homeServerMs: 8000, voiceMs: 60000 });
});

test("a slow voice call under the voice limit succeeds", async () => {
  slowOrigin(SLOW_ORIGIN_MS);
  const res = await proxy("POST", "/api/voice");
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { text: "hello" });
});

const otherRoutes = [
  ["POST", "/api/search"],
  ["GET", "/api/voice"],
  ["POST", "/api/voice/other"],
];

for (const [method, path] of otherRoutes) {
  test(`the same slow call on ${method} ${path} is offline`, async () => {
    slowOrigin(SLOW_ORIGIN_MS);
    await assertOffline(await proxy(method, path));
  });
}

test("a voice call past the voice limit is offline", async () => {
  slowOrigin(SCALED.voiceMs * 3);
  await assertOffline(await proxy("POST", "/api/voice"));
});
