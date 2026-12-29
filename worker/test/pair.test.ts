import { test } from "node:test";
import assert from "node:assert/strict";
import { sha256, type Env } from "../src/auth.ts";
import { PASSWORD, call, login, makeEnv, post } from "./helpers.ts";
import {
  RELAY,
  mint,
  pairDevice,
  pairWithNoName,
  pairedEnv,
  rowsOf,
  sendCode,
  unlockWith,
  withCookies,
} from "./pair-helpers.ts";

const WRONG = { error: "That code is wrong", code: "wrong" };
const EXPIRED = { error: "That code has expired", code: "expired" };
const HOUR_SECONDS = 60 * 60;

test("mint with the relay token gives an 8 character code that lasts 10 minutes", async () => {
  const { env, db } = pairedEnv();
  const res = await call(env, "/api/pair/code", post({}, RELAY));
  const body = (await res.json()) as { code: string; expires_in: number };
  assert.match(body.code, /^[A-Z2-9]{8}$/);
  assert.equal(body.expires_in, 600);
  assert.deepEqual(
    rowsOf(db, "pair_codes").map((row) => row.code_hash),
    [await sha256(body.code)],
  );
});

test("a sixth live code removes the oldest one, and an expired code does not count", async () => {
  const { env, db } = pairedEnv();
  const expired = await mint(env);
  db.exec("UPDATE pair_codes SET expires_at = expires_at - 700");
  const oldest = await mint(env);
  const next = await mint(env);
  await Promise.all(Array.from({ length: 4 }, () => mint(env)));
  const answers = [expired, oldest, next].map(async (code) => {
    const res = await sendCode(env, code);
    return ((await res.json()) as { code?: string }).code ?? res.status;
  });
  assert.deepEqual(await Promise.all(answers), ["expired", "wrong", 200]);
});

test("mint with no token and no paired session is 401", async () => {
  const { env } = pairedEnv();
  assert.equal((await call(env, "/api/pair/code", post({}))).status, 401);
  const wrong = await call(env, "/api/pair/code", post({}, { "X-Relay-Token": "nope" }));
  assert.equal(wrong.status, 401);
});

test("a paired and unlocked session can mint a code", async () => {
  const { env } = pairedEnv();
  const device = await pairDevice(env);
  const session = await unlockWith(env, device);
  const res = await call(env, "/api/pair/code", {
    method: "POST",
    ...withCookies(device, session),
  });
  assert.equal(res.status, 200);
  const locked = await call(env, "/api/pair/code", { method: "POST", ...withCookies(device) });
  assert.equal(locked.status, 401);
});

test("pair trades a code for a claim with a strict device cookie and stores only a hash", async () => {
  const { env, db } = pairedEnv();
  const res = await sendCode(env, await mint(env), " Kitchen tablet ", "tablet");
  assert.equal(res.status, 200);
  const cookie = res.headers.get("Set-Cookie") ?? "";
  assert.match(cookie, /^brain_device=[0-9a-f]{64};/);
  for (const flag of ["Path=/", "HttpOnly", "Secure", "SameSite=Strict", "Max-Age=31536000"])
    assert.ok(cookie.includes(flag), flag);
  const key = cookie.split(";")[0].split("=")[1];
  const [row] = rowsOf(db, "pair_claims");
  assert.deepEqual([row.name, row.type], ["Kitchen tablet", "tablet"]);
  assert.deepEqual(rowsOf(db, "devices"), []);
  assert.equal(row.key_hash, await sha256(key));
  assert.notEqual(row.key_hash, key);
  assert.deepEqual(rowsOf(db, "pair_codes"), []);
});

test("pair accepts a typed code in lower case with a dash", async () => {
  const { env } = pairedEnv();
  const code = await mint(env);
  const typed = `${code.slice(0, 4)}-${code.slice(4)}`.toLowerCase();
  assert.equal((await sendCode(env, typed)).status, 200);
});

test("a claim with no real name is 400 and does not use the code", async () => {
  const { env } = pairedEnv();
  const code = await mint(env);
  const nameless = await sendCode(env, code, "  ");
  assert.deepEqual(
    [nameless.status, await nameless.json()],
    [400, { error: "A name needs 1 to 60 letters" }],
  );
  assert.equal((await sendCode(env, code)).status, 200);
});

test("a wrong code is 400 and pairs nothing", async () => {
  const { env, db } = pairedEnv();
  await mint(env);
  const res = await sendCode(env, "AAAAAAAA");
  assert.deepEqual([res.status, await res.json()], [400, WRONG]);
  assert.equal(res.headers.get("Set-Cookie"), null);
  assert.deepEqual(rowsOf(db, "pair_claims"), []);
  assert.equal((await call(env, "/api/pair", post(null))).status, 400);
});

test("an expired code says so for a day, also after a new code, and then it is wrong", async () => {
  const { env, db } = pairedEnv();
  const code = await mint(env);
  const endAt = db.prepare("UPDATE pair_codes SET expires_at = ? WHERE code_hash = ?");
  const codeHash = await sha256(code);
  const now = Math.floor(Date.now() / 1000);
  endAt.run(now - 23 * HOUR_SECONDS, codeHash);
  await mint(env);
  const expired = await sendCode(env, code);
  assert.deepEqual([expired.status, await expired.json()], [400, EXPIRED]);
  endAt.run(now - 25 * HOUR_SECONDS, codeHash);
  await mint(env);
  const wrong = await sendCode(env, code);
  assert.deepEqual([wrong.status, await wrong.json()], [400, WRONG]);
  assert.deepEqual(rowsOf(db, "pair_claims"), []);
});

test("a used code is wrong the second time", async () => {
  const { env, db } = pairedEnv();
  const code = await mint(env);
  assert.equal((await sendCode(env, code)).status, 200);
  const again = await sendCode(env, code);
  assert.deepEqual([again.status, await again.json()], [400, WRONG]);
  assert.equal(rowsOf(db, "pair_claims").length, 1);
});

test("two pairs at once with one code make one claim", async () => {
  const { env, db } = pairedEnv();
  const code = await mint(env);
  const [one, two] = await Promise.all([sendCode(env, code), sendCode(env, code)]);
  assert.deepEqual([one.status, two.status].sort(), [200, 400]);
  assert.equal(rowsOf(db, "pair_claims").length, 1);
});

function guessFrom(env: Env, ips: string[]) {
  const guesses = ips.map((ip) => sendCode(env, "AAAAAAAA", "Hall tablet", "tablet", ip));
  return Promise.all(guesses.map(async (guess) => (await guess).status));
}

const ONE_CLIENT: [string, string[], string][] = [
  ["one address", Array<string>(21).fill("203.0.113.7"), "198.51.100.4"],
  [
    "one IPv6 home network",
    Array.from({ length: 21 }, (_, i) => `2001:db8:0:7::${i + 1}`),
    "2001:db8:0:8::1",
  ],
];

for (const [title, ips, neighbour] of ONE_CLIENT)
  test(`from ${title}, 20 wrong codes answer wrong, the next is 429, and another client pairs`, async () => {
    const { env } = pairedEnv();
    const code = await mint(env);
    assert.deepEqual(await guessFrom(env, ips), [...Array<number>(20).fill(400), 429]);
    const other = await sendCode(env, code, "Kitchen tablet", "tablet", neighbour);
    assert.equal(other.status, 200);
  });

test("with pairing on, an api call with no device key is 401 Pair this device first", async () => {
  const { env } = pairedEnv();
  for (const path of ["/api/unlock", "/api/inbox", "/api/notes", "/api/devices"]) {
    const res = await call(env, path);
    assert.equal(res.status, 401, path);
    assert.deepEqual(await res.json(), { error: "Pair this device first" });
  }
  assert.equal((await call(env, "/api/health")).status, 200);
});

test("a paired device reaches unlock and the locked routes", async () => {
  const { env } = pairedEnv();
  const device = await pairDevice(env);
  assert.deepEqual(await (await call(env, "/api/unlock", withCookies(device))).json(), {
    unlocked: false,
  });
  const unlock = await call(env, "/api/unlock", {
    ...post({ password: "correct horse" }),
    headers: { Cookie: device },
  });
  assert.equal(unlock.status, 200);
  const session = (unlock.headers.get("Set-Cookie") ?? "").split(";")[0];
  const inbox = await call(env, "/api/inbox", {
    ...post({ client_id: "a", text: "hi" }),
    headers: { Cookie: `${device}; ${session}` },
  });
  assert.equal(inbox.status, 200);
});

test("a device key alone does not skip the password", async () => {
  const { env } = pairedEnv();
  const device = await pairDevice(env);
  assert.equal(
    (await call(env, "/api/inbox", { method: "POST", ...withCookies(device) })).status,
    401,
  );
});

test("a made up device key is 401", async () => {
  const { env } = pairedEnv();
  await pairDevice(env);
  const res = await call(env, "/api/unlock", withCookies(`brain_device=${"a".repeat(64)}`));
  assert.equal(res.status, 401);
});

test("the list shows paired devices without any key", async () => {
  const { env, db } = pairedEnv();
  const first = await pairDevice(env, "Phone");
  await pairWithNoName(env, "laptop");
  await pairWithNoName(env, "fridge");
  db.exec("UPDATE devices SET created_at = created_at + rowid");
  const session = await unlockWith(env, first);
  const res = await call(env, "/api/devices", withCookies(first, session));
  const { devices } = (await res.json()) as {
    devices: { name: string; type: string | null; current: boolean; key_hash?: string }[];
  };
  assert.deepEqual(
    devices.map((d) => [d.name, d.type, d.current]),
    [
      ["Phone", null, true],
      ["", "laptop", false],
      ["", null, false],
    ],
  );
  assert.equal(JSON.stringify(devices).includes("key_hash"), false);
});

test("delete removes a device and its next call is 401", async () => {
  const { env } = pairedEnv();
  const phone = await pairDevice(env, "Phone");
  const laptop = await pairDevice(env, "Laptop");
  const session = await unlockWith(env, phone);
  const list = (await (await call(env, "/api/devices", withCookies(phone, session))).json()) as {
    devices: { id: string; name: string }[];
  };
  const target = list.devices.find((d) => d.name === "Laptop")!;
  const res = await call(env, `/api/devices/${target.id}`, {
    method: "DELETE",
    ...withCookies(phone, session),
  });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("Set-Cookie"), null);
  assert.equal((await call(env, "/api/unlock", withCookies(laptop))).status, 401);
  assert.equal((await call(env, "/api/unlock", withCookies(phone))).status, 200);
  const again = await call(env, `/api/devices/${target.id}`, {
    method: "DELETE",
    ...withCookies(phone, session),
  });
  assert.equal(again.status, 404);
});

test("a device can delete itself and its cookie is cleared", async () => {
  const { env } = pairedEnv();
  const phone = await pairDevice(env);
  const session = await unlockWith(env, phone);
  const { devices } = (await (
    await call(env, "/api/devices", withCookies(phone, session))
  ).json()) as {
    devices: { id: string }[];
  };
  const res = await call(env, `/api/devices/${devices[0].id}`, {
    method: "DELETE",
    ...withCookies(phone, session),
  });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { deleted: true, id: devices[0].id, self: true });
  assert.match(res.headers.get("Set-Cookie") ?? "", /^brain_device=;.*Max-Age=0/);
  assert.equal((await call(env, "/api/unlock", withCookies(phone))).status, 401);
});

test("delete and list need the password session too", async () => {
  const { env } = pairedEnv();
  const phone = await pairDevice(env);
  assert.equal((await call(env, "/api/devices", withCookies(phone))).status, 401);
  const res = await call(env, "/api/devices/x", { method: "DELETE", ...withCookies(phone) });
  assert.equal(res.status, 401);
});

test("a device used after a day gets a renewed cookie", async () => {
  const { env, db } = pairedEnv();
  const phone = await pairDevice(env);
  db.exec("UPDATE devices SET last_seen = last_seen - 2 * 24 * 60 * 60");
  const res = await call(env, "/api/unlock", withCookies(phone));
  assert.match(
    res.headers.get("Set-Cookie") ?? "",
    /^brain_device=[0-9a-f]{64};.*Max-Age=31536000/,
  );
  const seen = Number(rowsOf(db, "devices")[0].last_seen);
  assert.ok(seen > Date.now() / 1000 - 60, `got ${seen}`);
});

test("the relay token still works with pairing on", async () => {
  const { env } = pairedEnv();
  assert.equal((await call(env, "/relay/pending", { headers: RELAY })).status, 200);
  assert.equal((await call(env, "/relay/pending")).status, 401);
});

test("pairing off keeps the old behaviour: no device key needed", async () => {
  const { env } = makeEnv();
  assert.equal((await call(env, "/api/unlock")).status, 200);
  assert.ok((await login(env)).startsWith("brain_session="));
});

test("a missing D1 binding is a plain 500 with no stack", async () => {
  const { env } = makeEnv({ PAIRING: "1", DB: undefined as never });
  for (const [path, init] of [
    ["/api/pair", post({ code: "AAAAAAAA" })],
    ["/api/pair/code", post({}, RELAY)],
    ["/api/unlock", {}],
  ] as const) {
    const res = await call(env, path, init);
    assert.equal(res.status, 500, path);
    assert.deepEqual(await res.json(), {
      error: "The Worker has no database. Run the setup again",
    });
  }
});

test("a stranger's bad pairing codes from many networks leave unlock open", async () => {
  const { env } = pairedEnv({ PAIRING: "" });
  const statuses = await guessFrom(
    env,
    Array.from({ length: 220 }, (_, i) => `2001:db8:0:${i + 1}::1`),
  );
  assert.equal(statuses.filter((status) => status === 429).length, 20);
  const res = await call(env, "/api/unlock", post({ password: PASSWORD }));
  assert.equal(res.status, 200);
});
