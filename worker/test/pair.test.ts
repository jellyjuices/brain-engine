import { test } from "node:test";
import assert from "node:assert/strict";
import type { Env } from "../src/auth.ts";
import { sha256 } from "../src/auth.ts";
import { PASSWORD, call, login, makeEnv, post } from "./helpers.ts";

const RELAY = { "X-Relay-Token": "relay-tok" };

function pairedEnv() {
  return makeEnv({ PAIRING: "1" });
}

async function mint(env: Env, headers: Record<string, string> = RELAY): Promise<string> {
  const res = await call(env, "/api/pair/code", post({}, headers));
  assert.equal(res.status, 200);
  return ((await res.json()) as { code: string }).code;
}

async function pairDevice(env: Env, name = "Test device"): Promise<string> {
  const res = await call(env, "/api/pair", post({ code: await mint(env), name }));
  assert.equal(res.status, 200);
  return (res.headers.get("Set-Cookie") ?? "").split(";")[0];
}

async function unlockWith(env: Env, device: string): Promise<string> {
  const res = await call(env, "/api/unlock", {
    ...post({ password: PASSWORD }),
    headers: { Cookie: device },
  });
  assert.equal(res.status, 200);
  return (res.headers.get("Set-Cookie") ?? "").split(";")[0];
}

function withCookies(...cookies: string[]) {
  return { headers: { Cookie: cookies.join("; ") } };
}

test("mint with the relay token gives an 8 character code that lasts 10 minutes", async () => {
  const { env, db } = pairedEnv();
  const res = await call(env, "/api/pair/code", post({}, RELAY));
  const body = (await res.json()) as { code: string; expires_in: number };
  assert.match(body.code, /^[A-Z2-9]{8}$/);
  assert.equal(body.expires_in, 600);
  assert.equal(db.codes.has(await sha256(body.code)), true);
  assert.equal(db.codes.has(body.code), false);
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

test("pair trades a code for a strict device cookie and stores only a hash", async () => {
  const { env, db } = pairedEnv();
  const res = await call(env, "/api/pair", post({ code: await mint(env), name: "Kitchen tablet" }));
  assert.equal(res.status, 200);
  const cookie = res.headers.get("Set-Cookie") ?? "";
  assert.match(cookie, /^brain_device=[0-9a-f]{64};/);
  for (const flag of ["Path=/", "HttpOnly", "Secure", "SameSite=Strict", "Max-Age=31536000"])
    assert.ok(cookie.includes(flag), flag);
  const key = cookie.split(";")[0].split("=")[1];
  const [row] = [...db.devices.values()];
  assert.equal(row.name, "Kitchen tablet");
  assert.equal(row.key_hash, await sha256(key));
  assert.notEqual(row.key_hash, key);
  assert.equal(db.codes.size, 0);
});

test("pair accepts a typed code in lower case with a dash", async () => {
  const { env } = pairedEnv();
  const code = await mint(env);
  const typed = `${code.slice(0, 4)}-${code.slice(4)}`.toLowerCase();
  assert.equal((await call(env, "/api/pair", post({ code: typed }))).status, 200);
});

test("a wrong code is 400 and pairs nothing", async () => {
  const { env, db } = pairedEnv();
  await mint(env);
  const res = await call(env, "/api/pair", post({ code: "AAAAAAAA" }));
  assert.equal(res.status, 400);
  assert.equal(res.headers.get("Set-Cookie"), null);
  assert.equal(db.devices.size, 0);
  assert.equal((await call(env, "/api/pair", post({}))).status, 400);
});

test("an expired code is 400", async () => {
  const { env, db } = pairedEnv();
  const code = await mint(env);
  db.codes.get(await sha256(code))!.expires_at = Math.floor(Date.now() / 1000) - 1;
  assert.equal((await call(env, "/api/pair", post({ code }))).status, 400);
  assert.equal(db.devices.size, 0);
});

test("a used code is 400 the second time", async () => {
  const { env, db } = pairedEnv();
  const code = await mint(env);
  assert.equal((await call(env, "/api/pair", post({ code }))).status, 200);
  assert.equal((await call(env, "/api/pair", post({ code }))).status, 400);
  assert.equal(db.devices.size, 1);
});

test("two pairs at once with one code make one device", async () => {
  const { env, db } = pairedEnv();
  const code = await mint(env);
  const [one, two] = await Promise.all([
    call(env, "/api/pair", post({ code })),
    call(env, "/api/pair", post({ code })),
  ]);
  assert.deepEqual([one.status, two.status].sort(), [200, 400]);
  assert.equal(db.devices.size, 1);
});

test("pair slows down after too many bad codes", async () => {
  const { env } = pairedEnv();
  const seen: number[] = [];
  for (let i = 0; i < 7; i += 1)
    seen.push((await call(env, "/api/pair", post({ code: "AAAAAAAA" }))).status);
  assert.equal(seen.at(-1), 429);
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
  const { env } = pairedEnv();
  const first = await pairDevice(env, "Phone");
  await pairDevice(env, "Laptop");
  const session = await unlockWith(env, first);
  const res = await call(env, "/api/devices", withCookies(first, session));
  const { devices } = (await res.json()) as {
    devices: { name: string; current: boolean; key_hash?: string }[];
  };
  assert.deepEqual(
    devices.map((d) => [d.name, d.current]),
    [
      ["Phone", true],
      ["Laptop", false],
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
  const [row] = [...db.devices.values()];
  row.last_seen -= 2 * 24 * 60 * 60;
  const res = await call(env, "/api/unlock", withCookies(phone));
  assert.match(
    res.headers.get("Set-Cookie") ?? "",
    /^brain_device=[0-9a-f]{64};.*Max-Age=31536000/,
  );
  assert.ok(row.last_seen > Date.now() / 1000 - 60);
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

test("a stranger's bad pairing codes from many addresses leave unlock open", async () => {
  const { env } = makeEnv();
  const ips = Array.from({ length: 220 }, (_, i) => `2001:db8::2:${i + 1}`);
  const guesses = ips.map((ip) => call(env, "/api/pair", { ...post({ code: "AAAAAAAA" }), ip }));
  const statuses = (await Promise.all(guesses)).map((res) => res.status);
  assert.equal(statuses.filter((status) => status === 429).length, 20);
  const res = await call(env, "/api/unlock", post({ password: PASSWORD }));
  assert.equal(res.status, 200);
});
