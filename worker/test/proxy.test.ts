import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { call, login, makeEnv, post } from "./helpers.ts";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

interface Seen {
  url: string;
  init: RequestInit & { headers: Headers };
}

function stub(respond: () => Response | Promise<Response>): Seen[] {
  const seen: Seen[] = [];
  globalThis.fetch = (async (url: string, init: RequestInit & { headers: Headers }) => {
    seen.push({ url: String(url), init });
    return respond();
  }) as typeof fetch;
  return seen;
}

async function setup() {
  const { env } = makeEnv({ MAC_ORIGIN: "https://mac.example.com/", SERVER_TOKEN: "srv-token" });
  return { env, cookie: await login(env) };
}

test("proxy forwards method, path, query and body with the server token, without cookie", async () => {
  const { env, cookie } = await setup();
  const seen = stub(() => Response.json({ ok: 1 }));
  const res = await call(env, "/api/search?q=doctor&type=Person", {
    ...post(
      { ref: "a" },
      { Cookie: cookie, Authorization: "Bearer phone", "Content-Type": "application/json" },
    ),
  });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: 1 });
  assert.equal(seen.length, 1);
  assert.equal(seen[0].url, "https://mac.example.com/api/search?q=doctor&type=Person");
  assert.equal(seen[0].init.method, "POST");
  assert.equal(seen[0].init.headers.get("Authorization"), "Bearer srv-token");
  assert.equal(seen[0].init.headers.get("Cookie"), null);
  assert.equal(seen[0].init.headers.get("Content-Type"), "application/json");
  assert.equal(
    new TextDecoder().decode(seen[0].init.body as ArrayBuffer),
    JSON.stringify({ ref: "a" }),
  );
});

test("proxy passes a Mac error status and body through", async () => {
  const { env, cookie } = await setup();
  stub(() => Response.json({ error: "changed", current: {} }, { status: 409 }));
  const res = await call(env, "/api/notes/projects/a.md", {
    method: "PUT",
    body: "{}",
    headers: { Cookie: cookie },
  });
  assert.equal(res.status, 409);
  assert.equal(((await res.json()) as { error: string }).error, "changed");
});

for (const status of [502, 503, 504, 530]) {
  test(`proxy says the Mac is offline when the tunnel answers ${status}`, async () => {
    const { env, cookie } = await setup();
    stub(() => new Response("tunnel", { status }));
    const res = await call(env, "/api/today", { headers: { Cookie: cookie } });
    assert.equal(res.status, 503);
    assert.deepEqual(await res.json(), { error: "Your home server is offline", offline: true });
  });
}

test("proxy says the Mac is offline on a network failure", async () => {
  const { env, cookie } = await setup();
  stub(() => {
    throw new TypeError("fetch failed");
  });
  const down = await call(env, "/api/today", { headers: { Cookie: cookie } });
  assert.equal(down.status, 503);
  assert.deepEqual(await down.json(), { error: "Your home server is offline", offline: true });
});

test("proxy is offline when MAC_ORIGIN is not set, and never reached when locked", async () => {
  const { env: bare } = makeEnv();
  const cookie = await login(bare);
  const seen = stub(() => Response.json({}));
  assert.equal((await call(bare, "/api/today", { headers: { Cookie: cookie } })).status, 503);
  const { env } = makeEnv({ MAC_ORIGIN: "https://mac.example.com" });
  assert.equal((await call(env, "/api/today")).status, 401);
  assert.equal(seen.length, 0);
});

function homeBinding(): { binding: Fetcher; seen: Seen[] } {
  const seen: Seen[] = [];
  async function fetchHome(url: string, init: Seen["init"]) {
    seen.push({ url, init });
    return Response.json({ from: "binding" });
  }
  return { binding: { fetch: fetchHome } as unknown as Fetcher, seen };
}

for (const origin of [undefined, "https://mac.example.com"]) {
  test(`proxy uses the HOME binding with the server token when MAC_ORIGIN is ${origin}`, async () => {
    const { binding, seen } = homeBinding();
    const { env } = makeEnv({ HOME: binding, MAC_ORIGIN: origin, SERVER_TOKEN: "srv-token" });
    const cookie = await login(env);
    const overInternet = stub(() => Response.json({}));
    const res = await call(env, "/api/search?q=doctor", { headers: { Cookie: cookie } });
    assert.deepEqual(await res.json(), { from: "binding" });
    assert.equal(overInternet.length, 0);
    assert.equal(seen[0].url, "http://home.internal/api/search?q=doctor");
    assert.equal(seen[0].init.headers.get("Authorization"), "Bearer srv-token");
  });
}

test("proxy says there is no way to the home server when HOME and MAC_ORIGIN are both missing", async () => {
  const { env } = makeEnv({ MAC_ORIGIN: undefined });
  const res = await call(env, "/api/today", { headers: { Cookie: await login(env) } });
  assert.equal(res.status, 503);
  assert.deepEqual(await res.json(), {
    error: "This app has no way to reach your home server",
    offline: true,
  });
});

const agentTokenCalls = [
  ["POST", "/api/agent-token"],
  ["DELETE", "/api/agent-token"],
  ["POST", "/api/agent-token/"],
  ["POST", "/api/Agent-Token"],
];

for (const [method, path] of agentTokenCalls) {
  test(`${method} ${path} from a phone session is 403 and never reaches the Mac`, async () => {
    const { env, cookie } = await setup();
    const seen = stub(() => Response.json({ token: "minted" }));
    const res = await call(env, path, { method, headers: { Cookie: cookie } });
    assert.equal(res.status, 403);
    assert.deepEqual(await res.json(), { error: "Do this on your home server" });
    assert.equal(seen.length, 0);
  });
}
