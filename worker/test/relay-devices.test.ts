import { test } from "node:test";
import assert from "node:assert/strict";
import type { Env } from "../src/auth.ts";
import { call } from "./helpers.ts";
import {
  RELAY,
  pairDevice,
  pairWithNoName,
  pairedEnv,
  rowsOf,
  withCookies,
} from "./pair-helpers.ts";

const NO_DEVICE = { error: "No such device" };

function ask(env: Env, method: string, path: string, body?: unknown, headers = RELAY) {
  return call(env, `/relay/devices${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

async function answer(res: Response) {
  return [res.status, await res.json()];
}

test("the relay token lists, renames and deletes devices with no device key and no session", async () => {
  const { env } = pairedEnv();
  assert.deepEqual(await answer(await ask(env, "GET", "")), [200, { devices: [] }]);
  const { id, cookie } = await pairWithNoName(env, "tablet");
  assert.deepEqual(await answer(await ask(env, "PATCH", `/${id}`, { name: "Kitchen tablet" })), [
    200,
    { renamed: true, id, name: "Kitchen tablet" },
  ]);
  assert.equal((await ask(env, "PATCH", `/${id}`, { name: "Hall tablet" })).status, 200);
  const list = (await (await ask(env, "GET", "")).json()) as { devices: Record<string, unknown>[] };
  assert.deepEqual(
    list.devices.map(({ id, name, type, current }) => ({ id, name, type, current })),
    [{ id, name: "Hall tablet", type: "tablet", current: false }],
  );
  assert.deepEqual(await answer(await ask(env, "DELETE", `/${id}`)), [
    200,
    { deleted: true, id, self: false },
  ]);
  assert.deepEqual(await answer(await ask(env, "GET", "")), [200, { devices: [] }]);
  assert.equal((await call(env, "/api/unlock", withCookies(cookie))).status, 401);
});

test("a wrong relay token is 401 on each device route and changes nothing", async () => {
  const { env, db } = pairedEnv();
  await pairDevice(env, "Phone");
  const [device] = rowsOf(db, "devices");
  const wrong = { "X-Relay-Token": "nope" };
  const seen = await Promise.all([
    ask(env, "GET", "", undefined, wrong),
    ask(env, "PATCH", `/${device.id}`, { name: "Not my name" }, wrong),
    ask(env, "DELETE", `/${device.id}`, undefined, wrong),
  ]);
  assert.deepEqual(
    seen.map((res) => res.status),
    [401, 401, 401],
  );
  assert.deepEqual(rowsOf(db, "devices"), [{ ...device, name: "Phone", revoked_at: null }]);
});

const REFUSED: [string, string, string, unknown, number, unknown][] = [
  ["a rename of an unknown device", "PATCH", "/gone", { name: "Old laptop" }, 404, NO_DEVICE],
  ["a delete of an unknown device", "DELETE", "/gone", undefined, 404, NO_DEVICE],
  [
    "a rename to an empty name",
    "PATCH",
    "/gone",
    { name: " " },
    400,
    { error: "A name needs 1 to 60 letters" },
  ],
  ["another method", "POST", "/gone", {}, 405, { error: "Method not allowed" }],
];

for (const [title, method, path, body, status, error] of REFUSED)
  test(`with the relay token, ${title} is ${status}`, async () => {
    const { env } = pairedEnv();
    assert.deepEqual(await answer(await ask(env, method, path, body)), [status, error]);
  });
