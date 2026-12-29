import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { PAIR_SYMBOLS } from "../../engine/shared/pairing/symbols.ts";
import type { Env } from "../src/auth.ts";
import { call, login } from "./helpers.ts";
import {
  RELAY,
  claim,
  pairDevice,
  pairedEnv,
  rowsOf,
  unlockWith,
  withCookies,
} from "./pair-helpers.ts";

const NOT_PAIRED = { error: "Pair this device first" };
const LOCKED = { error: "This brain is locked" };
const NO_CLAIM = { error: "No such request" };
const GONE = { state: "gone" };
const CLAIMS = "/api/pair/claims";

async function ask(env: Env, method: string, path: string, headers: HeadersInit = {}) {
  const res = await call(env, path, { method, headers });
  return [res.status, await res.json()];
}

function refusals(env: Env, id: string, headers: HeadersInit, list = CLAIMS) {
  return Promise.all([
    ask(env, "GET", list, headers),
    ask(env, "POST", `${list}/${id}`, headers),
    ask(env, "DELETE", `${list}/${id}`, headers),
  ]);
}

function stopClock(t: TestContext) {
  t.mock.timers.enable({ apis: ["Date"], now: Date.UTC(2026, 11, 29, 9, 30) });
}

function cookies(...all: string[]) {
  return withCookies(...all).headers;
}

function status(env: Env, cookie: string) {
  return ask(env, "GET", "/api/pair/claim", cookies(cookie));
}

async function trusted(env: Env) {
  const phone = await pairDevice(env, "Pocket phone");
  return cookies(phone, await unlockWith(env, phone));
}

test("a claim draws 4 symbols from the list, and the device that waits sees the same 4", async (t) => {
  stopClock(t);
  const { env } = pairedEnv();
  const { id, symbols, cookie } = await claim(env);
  assert.equal(symbols.length, 4);
  assert.deepEqual(
    symbols.filter((one) => !PAIR_SYMBOLS.some((known) => known === one)),
    [],
  );
  assert.deepEqual(await status(env, cookie), [
    200,
    { state: "waiting", id, symbols, expires_in: 120 },
  ]);
});

test("the list has 32 different symbols, so a random byte gives each one the same chance", () => {
  assert.deepEqual([new Set(PAIR_SYMBOLS).size, 256 % PAIR_SYMBOLS.length], [32, 0]);
});

test("a device that waits gets 401 on every other route", async () => {
  const { env } = pairedEnv();
  const { cookie } = await claim(env);
  const routes = ["/api/unlock", "/api/inbox", "/api/notes", "/api/devices", CLAIMS];
  const answers = await Promise.all(routes.map((path) => ask(env, "GET", path, cookies(cookie))));
  assert.deepEqual(
    answers,
    routes.map(() => [401, NOT_PAIRED]),
  );
});

test("a trusted device sees the name, type and symbols of the claim, and approves it", async (t) => {
  stopClock(t);
  const { env } = pairedEnv();
  const phone = await trusted(env);
  const { id, symbols, cookie } = await claim(env, "Kitchen tablet", "tablet");
  t.mock.timers.tick(30_000);
  assert.deepEqual(await ask(env, "GET", CLAIMS, phone), [
    200,
    {
      claims: [{ id, name: "Kitchen tablet", type: "tablet", symbols, age: 30, expires_in: 90 }],
    },
  ]);
  assert.deepEqual(await ask(env, "POST", `${CLAIMS}/${id}`, phone), [200, { approved: true, id }]);
  assert.deepEqual(await status(env, cookie), [200, { state: "approved", id }]);
  assert.deepEqual(await ask(env, "GET", "/api/unlock", cookies(cookie)), [
    200,
    { unlocked: false },
  ]);
  assert.deepEqual(await ask(env, "GET", CLAIMS, phone), [200, { claims: [] }]);
});

test("a refused claim is gone, and its device stays out", async () => {
  const { env, db } = pairedEnv();
  const phone = await trusted(env);
  const { id, cookie } = await claim(env);
  assert.deepEqual(await ask(env, "DELETE", `${CLAIMS}/${id}`, phone), [
    200,
    { refused: true, id },
  ]);
  assert.deepEqual(await status(env, cookie), [200, GONE]);
  assert.deepEqual(await ask(env, "GET", "/api/unlock", cookies(cookie)), [401, NOT_PAIRED]);
  assert.deepEqual(await ask(env, "POST", `${CLAIMS}/${id}`, phone), [404, NO_CLAIM]);
  assert.deepEqual(rowsOf(db, "pair_claims"), []);
});

test("a claim cannot be approved after 2 minutes, and its row is deleted", async (t) => {
  stopClock(t);
  const { env, db } = pairedEnv();
  const { id, cookie } = await claim(env);
  t.mock.timers.tick(120_000);
  assert.deepEqual(await ask(env, "POST", `/relay/claims/${id}`, RELAY), [404, NO_CLAIM]);
  assert.deepEqual(await status(env, cookie), [200, GONE]);
  assert.deepEqual([rowsOf(db, "pair_claims"), rowsOf(db, "devices")], [[], []]);
});

test("an approval takes only the claim it names, not a newer one", async () => {
  const { env } = pairedEnv();
  const shown = await claim(env, "Kitchen tablet");
  const newer = await claim(env, "Stranger");
  await ask(env, "POST", `/relay/claims/${shown.id}`, RELAY);
  const [, list] = await ask(env, "GET", "/relay/claims", RELAY);
  assert.deepEqual(
    (list as { claims: { id: string }[] }).claims.map(({ id }) => id),
    [newer.id],
  );
});

for (const pairing of ["1", ""]) {
  const mode = pairing ? "on" : "off";

  test(`with pairing ${mode}, a device that waits cannot list, approve or refuse, also with a session`, async () => {
    const { env, db } = pairedEnv({ PAIRING: pairing });
    const { id, cookie } = await claim(env);
    const session = await login({ ...env, PAIRING: "" });
    assert.deepEqual(
      await refusals(env, id, cookies(cookie, session)),
      Array(3).fill([401, NOT_PAIRED]),
    );
    assert.deepEqual([rowsOf(db, "pair_claims").length, rowsOf(db, "devices")], [1, []]);
  });

  test(`with pairing ${mode}, a caller with only a session cannot list, approve or refuse`, async () => {
    const { env } = pairedEnv({ PAIRING: pairing });
    const { id } = await claim(env);
    const session = await login({ ...env, PAIRING: "" });
    assert.deepEqual(await refusals(env, id, cookies(session)), Array(3).fill([401, NOT_PAIRED]));
  });
}

test("a paired device that is locked cannot approve, and hears that the brain is locked", async () => {
  const { env } = pairedEnv();
  const phone = await pairDevice(env, "Pocket phone");
  const { id } = await claim(env);
  assert.deepEqual(await ask(env, "POST", `${CLAIMS}/${id}`, cookies(phone)), [401, LOCKED]);
});

test("a wrong relay token cannot list, approve or refuse, and the real one can refuse", async () => {
  const { env } = pairedEnv();
  const { id } = await claim(env);
  assert.deepEqual(
    await refusals(env, id, { "X-Relay-Token": "nope" }, "/relay/claims"),
    Array(3).fill([401, { error: "Relay token required" }]),
  );
  assert.deepEqual(await ask(env, "DELETE", `/relay/claims/${id}`, RELAY), [
    200,
    { refused: true, id },
  ]);
});
