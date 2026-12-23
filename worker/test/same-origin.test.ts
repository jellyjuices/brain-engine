import { test } from "node:test";
import assert from "node:assert/strict";
import { PASSWORD, call, makeEnv, post } from "./helpers.ts";

async function unlockWith(headers: Record<string, string>): Promise<number> {
  const { env } = makeEnv();
  return (await call(env, "/api/unlock", post({ password: PASSWORD }, headers))).status;
}

const allowed: [string, Record<string, string>][] = [
  ["no browser headers", {}],
  ["Sec-Fetch-Site same-origin", { "Sec-Fetch-Site": "same-origin" }],
  ["only our own Origin", { Origin: "https://brain.test" }],
];

const refused: [string, Record<string, string>][] = [
  ["Sec-Fetch-Site same-site", { "Sec-Fetch-Site": "same-site" }],
  ["Sec-Fetch-Site cross-site", { "Sec-Fetch-Site": "cross-site" }],
  ["Sec-Fetch-Site none", { "Sec-Fetch-Site": "none" }],
  ["another Origin", { Origin: "https://other.brain.test" }],
  ["an opaque Origin", { Origin: "null" }],
];

for (const [label, headers] of allowed) {
  test(`a change with ${label} passes`, async () => {
    assert.equal(await unlockWith(headers), 200);
  });
}

for (const [label, headers] of refused) {
  test(`a change with ${label} is 403`, async () => {
    assert.equal(await unlockWith(headers), 403);
  });
}

test("a read from another site is not refused for its origin", async () => {
  const { env } = makeEnv();
  const res = await call(env, "/api/health", { headers: { "Sec-Fetch-Site": "cross-site" } });
  assert.equal(res.status, 200);
});
