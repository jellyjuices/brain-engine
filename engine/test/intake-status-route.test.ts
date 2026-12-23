import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { apiBrain, apiFor } from "./api-helpers.ts";

test("intake status: a fresh brain is on the self track with a next stage", async (t) => {
  const api = await apiFor(t);
  const res = await api.call("GET", "/api/intake/status");
  assert.equal(res.status, 200);
  assert.equal(res.data.track, "self");
  assert.ok(res.data.next.key);
});

test("intake status: on the work track the work dump comes after setup", async (t) => {
  const root = apiBrain();
  mkdirSync(join(root, "me"), { recursive: true });
  writeFileSync(join(root, "me/settings.yaml"), "track: work\nstages_done:\n  setup: 2026-11-01\n");
  const api = await apiFor(t, root);
  const res = await api.call("GET", "/api/intake/status");
  assert.equal(res.data.track, "work");
  assert.equal(res.data.next.key, "work-dump");
});
