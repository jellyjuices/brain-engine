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

function makeHomeRespond(respond: () => Response | Promise<Response>) {
  const seen: Array<{ url: string; init: RequestInit }> = [];
  const home = {
    fetch: async (url: string, init: RequestInit) => {
      seen.push({ url: String(url), init });
      return respond();
    },
  } as unknown as Fetcher;
  return { home, seen };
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

test("proxy uses HOME when it is set", async () => {
  const { home, seen } = makeHomeRespond(() => Response.json({ ok: 1 }));
  const { env } = makeEnv({
    MAC_ORIGIN: "https://mac.example.com/",
    SERVER_TOKEN: "srv-token",
    HOME: home,
  });
  const cookie = await login(env);
  const res = await call(env, "/api/search?q=test", {
    ...post({}, { Cookie: cookie }),
  });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: 1 });
  assert.equal(seen.length, 1);
  assert.equal(seen[0].url, "http://home/api/search?q=test");
  assert.equal(seen[0].init.method, "POST");
  assert.equal((seen[0].init.headers as Headers).get("Authorization"), "Bearer srv-token");
});

test("proxy uses HOME and skips MAC_ORIGIN when both are set", async () => {
  const { home, seen: homeSeen } = makeHomeRespond(() => Response.json({ ok: 1 }));
  const { env } = makeEnv({
    MAC_ORIGIN: "https://mac.example.com/",
    SERVER_TOKEN: "srv-token",
    HOME: home,
  });
  const globalSeen = stub(() => Response.json({ should_not_appear: true }));
  const cookie = await login(env);
  const res = await call(env, "/api/today", { headers: { Cookie: cookie } });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: 1 });
  assert.equal(homeSeen.length, 1);
  assert.equal(globalSeen.length, 0);
});

test("proxy uses HOME without MAC_ORIGIN", async () => {
  const { home, seen } = makeHomeRespond(() => Response.json({ ok: 1 }));
  const { env } = makeEnv({
    SERVER_TOKEN: "srv-token",
    HOME: home,
  });
  const cookie = await login(env);
  const res = await call(env, "/api/today", { headers: { Cookie: cookie } });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: 1 });
  assert.equal(seen.length, 1);
});

for (const status of [502, 503, 504, 530]) {
  test(`proxy says offline when HOME answers ${status}`, async () => {
    const { home } = makeHomeRespond(() => new Response("tunnel", { status }));
    const { env } = makeEnv({
      MAC_ORIGIN: "https://mac.example.com/",
      SERVER_TOKEN: "srv-token",
      HOME: home,
    });
    const cookie = await login(env);
    const res = await call(env, "/api/today", { headers: { Cookie: cookie } });
    assert.equal(res.status, 503);
    assert.deepEqual(await res.json(), { error: "Your home server is offline", offline: true });
  });
}

test("proxy says offline when HOME throws", async () => {
  const { home } = makeHomeRespond(() => {
    throw new TypeError("fetch failed");
  });
  const { env } = makeEnv({
    MAC_ORIGIN: "https://mac.example.com/",
    SERVER_TOKEN: "srv-token",
    HOME: home,
  });
  const cookie = await login(env);
  const down = await call(env, "/api/today", { headers: { Cookie: cookie } });
  assert.equal(down.status, 503);
  assert.deepEqual(await down.json(), { error: "Your home server is offline", offline: true });
});
