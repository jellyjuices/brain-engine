import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import type { Env } from "../src/auth.ts";
import { PASSWORD, call, login, makeEnv, post } from "./helpers.ts";

const NOW = Date.UTC(2026, 10, 14, 9, 30);
const MINUTE = 60 * 1000;
const RELAY = { "X-Relay-Token": "relay-tok" };
const PAIR_FIRST = { error: "Pair this device first" };
const WRONG_CODE = { error: "That code is not right" };
const OFFLINE = { error: "This app has no way to reach your home server", offline: true };

function clockAt(t: TestContext, now: number) {
  t.mock.timers.enable({ apis: ["Date"], now });
}

async function mint(env: Env): Promise<string> {
  const res = await call(env, "/relay/pair-code", { method: "POST", headers: RELAY });
  return ((await res.json()) as { code: string }).code;
}

function pairWith(env: Env, code: string, name = "Kitchen tablet") {
  return call(env, "/api/pair", post({ code, name }));
}

function cookieOf(res: Response): string {
  return (res.headers.get("Set-Cookie") ?? "").split(";")[0];
}

interface Paired {
  id: string;
  device: string;
  cookie: string;
}

/** Pairs one device and unlocks it. `device` is its key cookie, `cookie` holds the session too. */
async function pairAndUnlock(env: Env, name?: string): Promise<Paired> {
  const res = await pairWith(env, await mint(env), name);
  const device = cookieOf(res);
  const { id } = (await res.json()) as { id: string };
  const unlocked = await call(env, "/api/unlock", post({ password: PASSWORD }, { Cookie: device }));
  return { id, device, cookie: `${device}; ${cookieOf(unlocked)}` };
}

function as(cookie: string, method = "GET"): RequestInit {
  return { method, headers: { Cookie: cookie } };
}

async function reply(res: Response) {
  return { status: res.status, body: await res.json() };
}

test("the relay token gets a typed code that ends in 10 minutes", async (t) => {
  clockAt(t, NOW);
  const { env } = makeEnv();
  const res = await call(env, "/relay/pair-code", { method: "POST", headers: RELAY });
  const body = (await res.json()) as { code: string; expires_at: number };
  assert.match(body.code, /^[A-HJ-NP-Z2-9]{8}$/);
  assert.equal(body.expires_at, NOW + 10 * MINUTE);
});

test("a good code pairs the device and sets its key as a strict one-year cookie", async () => {
  const { env } = makeEnv();
  const res = await pairWith(env, await mint(env));
  assert.equal(res.status, 200);
  assert.match(
    res.headers.get("Set-Cookie") ?? "",
    /^brain_device=[\w-]{43}; Path=\/; HttpOnly; Secure; SameSite=Strict; Max-Age=31536000$/,
  );
});

test("the pair reply never shows the key to the page", async () => {
  const { env } = makeEnv();
  const res = await pairWith(env, await mint(env));
  assert.deepEqual(Object.keys((await res.json()) as object), ["paired", "id", "name"]);
});

test("a code typed in small letters with a dash and spaces pairs", async () => {
  const { env } = makeEnv();
  const code = (await mint(env)).toLowerCase();
  const res = await pairWith(env, ` ${code.slice(0, 4)}-${code.slice(4)} `);
  assert.equal(res.status, 200);
});

test("the database holds no code and no key, only hashes", async () => {
  const { env, db } = makeEnv();
  const waiting = await mint(env);
  const key = cookieOf(await pairWith(env, await mint(env))).split("=")[1];
  const stored = JSON.stringify([
    db.devices.prepare("SELECT * FROM devices").all(),
    db.devices.prepare("SELECT * FROM pair_codes").all(),
  ]);
  assert.deepEqual(
    [waiting, key].filter((secret) => stored.includes(secret)),
    [],
  );
});

test("a code used twice is refused the second time", async () => {
  const { env } = makeEnv();
  const code = await mint(env);
  await pairWith(env, code);
  assert.deepEqual(await reply(await pairWith(env, code)), { status: 401, body: WRONG_CODE });
});

test("two devices with the same code at once: one pairs, one is refused", async () => {
  const { env } = makeEnv();
  const code = await mint(env);
  const both = await Promise.all([pairWith(env, code), pairWith(env, code)]);
  assert.deepEqual(both.map((res) => res.status).sort(), [200, 401]);
});

test("a code is refused once 10 minutes are up", async (t) => {
  clockAt(t, NOW);
  const { env } = makeEnv();
  const code = await mint(env);
  t.mock.timers.setTime(NOW + 10 * MINUTE);
  assert.deepEqual(await reply(await pairWith(env, code)), { status: 401, body: WRONG_CODE });
});

test("a code still pairs just before 10 minutes", async (t) => {
  clockAt(t, NOW);
  const { env } = makeEnv();
  const code = await mint(env);
  t.mock.timers.setTime(NOW + 10 * MINUTE - 1);
  assert.equal((await pairWith(env, code)).status, 200);
});

const badCodes: [string, unknown][] = [
  ["a wrong code", { code: "WRNGCDE2", name: "Kitchen tablet" }],
  ["no code", { name: "Kitchen tablet" }],
  ["a code that is not text", { code: 12345678, name: "Kitchen tablet" }],
];

for (const [label, body] of badCodes) {
  test(`${label} gets the plain error and no cookie`, async () => {
    const { env } = makeEnv();
    await mint(env);
    const res = await call(env, "/api/pair", post(body));
    assert.equal(res.headers.get("Set-Cookie"), null);
    assert.deepEqual(await reply(res), { status: 401, body: WRONG_CODE });
  });
}

test("a pair call with no name is 400 and does not spend the code", async () => {
  const { env } = makeEnv();
  const code = await mint(env);
  assert.equal((await pairWith(env, code, "  ")).status, 400);
  assert.equal((await pairWith(env, code)).status, 200);
});

test("a pair call with a null body is 400", async () => {
  const { env } = makeEnv();
  assert.equal((await call(env, "/api/pair", post(null))).status, 400);
});

async function guessFiveCodes(env: Env) {
  await Promise.all(Array.from({ length: 5 }, () => pairWith(env, "WRNGCDE2")));
}

test("the sixth pair try is 429 with Retry-After, even with a good code", async () => {
  const { env } = makeEnv();
  await guessFiveCodes(env);
  const res = await pairWith(env, await mint(env));
  assert.equal(res.status, 429);
  assert.match(res.headers.get("Retry-After") ?? "", /^[1-9]\d*$/);
});

test("wrong pairing codes do not use up the unlock tries", async () => {
  const { env } = makeEnv();
  await guessFiveCodes(env);
  assert.equal((await call(env, "/api/unlock", post({ password: PASSWORD }))).status, 200);
});

const closedRoutes = [
  ["GET", "/api/today"],
  ["GET", "/api/unlock"],
  ["POST", "/api/unlock"],
  ["POST", "/api/lock"],
  ["POST", "/api/inbox"],
  ["GET", "/api/devices"],
  ["POST", "/api/pair-code"],
  ["POST", "/api/agent-token"],
  ["GET", "/api/pair/"],
];

for (const [method, path] of closedRoutes) {
  test(`${method} ${path} with a session but no device key is 401 once a device is paired`, async () => {
    const { env } = makeEnv();
    const session = await login(env);
    await pairAndUnlock(env);
    const res = await call(env, path, as(session, method));
    assert.deepEqual(await reply(res), { status: 401, body: PAIR_FIRST });
  });
}

test("a made-up device key is 401", async () => {
  const { env } = makeEnv();
  await pairAndUnlock(env);
  const res = await call(env, "/api/unlock", as("brain_device=made-up-key"));
  assert.deepEqual(await reply(res), { status: 401, body: PAIR_FIRST });
});

test("health is open with no device key", async () => {
  const { env } = makeEnv();
  await pairAndUnlock(env);
  assert.equal((await call(env, "/api/health")).status, 200);
});

test("a second device pairs with no device key", async () => {
  const { env } = makeEnv();
  await pairAndUnlock(env);
  assert.equal((await pairWith(env, await mint(env))).status, 200);
});

test("a paired device that is not unlocked is still locked", async () => {
  const { env } = makeEnv();
  const { device } = await pairAndUnlock(env);
  const res = await call(env, "/api/today", as(device));
  assert.deepEqual(await reply(res), { status: 401, body: { error: "This brain is locked" } });
});

test("a paired and unlocked device reaches the home server call", async () => {
  const { env } = makeEnv();
  const { cookie } = await pairAndUnlock(env);
  const res = await call(env, "/api/today", as(cookie));
  assert.deepEqual(await reply(res), { status: 503, body: OFFLINE });
});

test("with no paired device, an unlocked session works as before", async () => {
  const { env } = makeEnv();
  const res = await call(env, "/api/today", as(await login(env)));
  assert.deepEqual(await reply(res), { status: 503, body: OFFLINE });
});

function dropDeviceTables(db: ReturnType<typeof makeEnv>["db"]) {
  db.devices.exec("DROP TABLE devices; DROP TABLE pair_codes;");
}

test("before the new tables exist, an unlocked session works as before", async () => {
  const { env, db } = makeEnv();
  dropDeviceTables(db);
  const res = await call(env, "/api/today", as(await login(env)));
  assert.deepEqual(await reply(res), { status: 503, body: OFFLINE });
});

test("before the new tables exist, asking for a code says to run setup", async () => {
  const { env, db } = makeEnv();
  dropDeviceTables(db);
  const res = await call(env, "/relay/pair-code", { method: "POST", headers: RELAY });
  assert.deepEqual(await reply(res), {
    status: 503,
    body: { error: "Run setup again on your home server, then pair this device" },
  });
});

test("any other database error fails the call, and never opens the app", async () => {
  const { env, db } = makeEnv();
  const session = await login(env);
  db.devices.close();
  await assert.rejects(call(env, "/api/today", as(session)));
});

test("a code is refused without the relay token", async () => {
  const { env } = makeEnv();
  assert.equal((await call(env, "/relay/pair-code", { method: "POST" })).status, 401);
});

test("a session on a device that is not paired gets no code", async () => {
  const { env } = makeEnv();
  const res = await call(env, "/api/pair-code", as(await login(env), "POST"));
  assert.deepEqual(await reply(res), { status: 401, body: PAIR_FIRST });
});

test("a paired device that is locked gets no code", async () => {
  const { env } = makeEnv();
  const { device } = await pairAndUnlock(env);
  assert.equal((await call(env, "/api/pair-code", as(device, "POST"))).status, 401);
});

test("a paired and unlocked device gets a code that pairs another", async () => {
  const { env } = makeEnv();
  const { cookie } = await pairAndUnlock(env);
  const res = await call(env, "/api/pair-code", as(cookie, "POST"));
  const { code } = (await res.json()) as { code: string };
  assert.equal((await pairWith(env, code)).status, 200);
});

test("the list shows each device with its dates and marks this one", async (t) => {
  clockAt(t, NOW);
  const { env } = makeEnv();
  const tablet = await pairAndUnlock(env, "Kitchen tablet");
  t.mock.timers.setTime(NOW + MINUTE);
  const laptop = await pairAndUnlock(env, "Work laptop");
  const res = await call(env, "/api/devices", as(laptop.cookie));
  const first = { created_at: NOW, last_seen_at: NOW };
  const second = { created_at: NOW + MINUTE, last_seen_at: NOW + MINUTE };
  assert.deepEqual(await res.json(), {
    devices: [
      { id: tablet.id, name: "Kitchen tablet", ...first, current: false },
      { id: laptop.id, name: "Work laptop", ...second, current: true },
    ],
  });
});

test("a call an hour later renews the cookie", async (t) => {
  clockAt(t, NOW);
  const { env } = makeEnv();
  const { device, cookie } = await pairAndUnlock(env);
  t.mock.timers.setTime(NOW + 60 * MINUTE);
  assert.equal(cookieOf(await call(env, "/api/today", as(cookie))), device);
});

test("a call an hour later moves the last seen date", async (t) => {
  clockAt(t, NOW);
  const { env, db } = makeEnv();
  const { cookie } = await pairAndUnlock(env);
  t.mock.timers.setTime(NOW + 60 * MINUTE);
  await call(env, "/api/today", as(cookie));
  const row = db.devices.prepare("SELECT last_seen_at FROM devices").get();
  assert.equal(row?.last_seen_at, NOW + 60 * MINUTE);
});

test("a deleted device is 401 on its next call, even with a live session", async () => {
  const { env } = makeEnv();
  const lost = await pairAndUnlock(env, "Lost phone");
  const kept = await pairAndUnlock(env, "Work laptop");
  const gone = await call(env, `/api/devices/${lost.id}`, as(kept.cookie, "DELETE"));
  assert.deepEqual(await reply(gone), { status: 200, body: { ok: true } });
  const res = await call(env, "/api/today", as(lost.cookie));
  assert.deepEqual(await reply(res), { status: 401, body: PAIR_FIRST });
});

test("a deleted device leaves the list", async () => {
  const { env } = makeEnv();
  const lost = await pairAndUnlock(env, "Lost phone");
  const kept = await pairAndUnlock(env, "Work laptop");
  await call(env, `/api/devices/${lost.id}`, as(kept.cookie, "DELETE"));
  const res = await call(env, "/api/devices", as(kept.cookie));
  const { devices } = (await res.json()) as { devices: { id: string }[] };
  assert.deepEqual(
    devices.map((d) => d.id),
    [kept.id],
  );
});

test("deleting the last device does not open the app to a device with no key", async () => {
  const { env } = makeEnv();
  const session = await login(env);
  const only = await pairAndUnlock(env);
  await call(env, `/api/devices/${only.id}`, as(only.cookie, "DELETE"));
  const res = await call(env, "/api/today", as(session));
  assert.deepEqual(await reply(res), { status: 401, body: PAIR_FIRST });
});

test("deleting a device that is not in the list is 404", async () => {
  const { env } = makeEnv();
  const { cookie } = await pairAndUnlock(env);
  const res = await call(env, "/api/devices/no-such-device", as(cookie, "DELETE"));
  assert.deepEqual(await reply(res), { status: 404, body: { error: "That device is not paired" } });
});
