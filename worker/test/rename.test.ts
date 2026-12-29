import { test } from "node:test";
import assert from "node:assert/strict";
import { call } from "./helpers.ts";
import {
  pairDevice,
  pairWithNoName,
  pairedEnv,
  rename,
  rowsOf,
  unlockWith,
  withCookies,
} from "./pair-helpers.ts";

const LOCKED = { error: "This brain is locked" };

function namesIn(db: Parameters<typeof rowsOf>[0]) {
  return rowsOf(db, "devices").map(({ name }) => name);
}

test("a new device sends its first name with only its own key, and a second name needs a session", async () => {
  const { env, db } = pairedEnv();
  const phone = await pairDevice(env, "Phone");
  const tablet = await pairWithNoName(env, "tablet");
  assert.deepEqual(namesIn(db), ["Phone", ""]);

  const other = await rename(env, tablet.id, "Not my name", phone);
  assert.deepEqual([other.status, await other.json()], [401, LOCKED]);

  const first = await rename(env, tablet.id, "  Kitchen tablet ", tablet.cookie);
  assert.deepEqual(
    [first.status, await first.json()],
    [200, { renamed: true, id: tablet.id, name: "Kitchen tablet" }],
  );

  const second = await rename(env, tablet.id, "Hall tablet", tablet.cookie);
  assert.deepEqual([second.status, await second.json()], [401, LOCKED]);
  assert.deepEqual(namesIn(db), ["Phone", "Kitchen tablet"]);
});

test("an unlocked device renames another one, and an unknown or deleted id is 404", async () => {
  const { env, db } = pairedEnv();
  const phone = await pairDevice(env, "Phone");
  const session = await unlockWith(env, phone);
  const laptop = await pairWithNoName(env, "laptop");
  assert.equal((await rename(env, laptop.id, "Work laptop", phone, session)).status, 200);
  assert.equal((await rename(env, laptop.id, "Home laptop", phone, session)).status, 200);
  assert.deepEqual(namesIn(db), ["Phone", "Home laptop"]);

  const unknown = "5b0c1f7e-3d52-4c1a-9a53-0d9d4c1f2a77";
  assert.equal((await rename(env, unknown, "Old laptop", phone, session)).status, 404);
  await call(env, `/api/devices/${laptop.id}`, {
    method: "DELETE",
    ...withCookies(phone, session),
  });
  assert.equal((await rename(env, laptop.id, "Old laptop", phone, session)).status, 404);
  assert.equal((await rename(env, laptop.id, "Old laptop", laptop.cookie)).status, 401);
});

test("a rename with no device key is 401, also with a session", async () => {
  const { env } = pairedEnv();
  const { id, cookie } = await pairWithNoName(env);
  const session = await unlockWith(env, cookie);
  const res = await rename(env, id, "Kitchen tablet", session);
  assert.deepEqual([res.status, await res.json()], [401, { error: "Pair this device first" }]);
});

const NAMES: [string, unknown, number][] = [
  ["only spaces", "   ", 400],
  ["not text", 42, 400],
  ["61 letters", "a".repeat(61), 400],
  ["60 letters with spaces around them", ` ${"a".repeat(60)} `, 200],
  ["60 family emoji", "👨‍👩‍👧‍👦".repeat(60), 200],
  ["60 accented letters in two parts", "e\u0301".repeat(60), 200],
];

for (const [title, name, status] of NAMES)
  test(`a name of ${title} is ${status}`, async () => {
    const { env } = pairedEnv();
    const { id, cookie } = await pairWithNoName(env);
    assert.equal((await rename(env, id, name, cookie)).status, status);
  });
