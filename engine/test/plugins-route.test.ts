import { test } from "node:test";
import assert from "node:assert/strict";
import { apiFor } from "./api-helpers.ts";

test("GET lists calendar and hex, both with state off", async (t) => {
  const api = await apiFor(t);

  const r = await api.call("GET", "/api/plugins");

  assert.equal(r.status, 200);
  assert.ok(r.data.plugins);
  const names = r.data.plugins.map((p: { name: string }) => p.name);
  assert.ok(names.includes("calendar"));
  assert.ok(names.includes("hex"));
  for (const p of r.data.plugins) {
    assert.equal(p.state, "off");
    assert.equal(p.on, false);
  }
});

test("PUT on hex with setup returns on, and GET shows the same", async (t) => {
  const api = await apiFor(t);

  const put = await api.call("PUT", "/api/plugins", {
    name: "hex",
    on: true,
    setup: { brain_url: "http://127.0.0.1:8787" },
  });

  assert.equal(put.status, 200);
  assert.equal(put.data.plugins[0].state, "on");
  assert.equal(put.data.plugins[0].on, true);

  const get = await api.call("GET", "/api/plugins");

  assert.equal(get.status, 200);
  const hex = get.data.plugins.find((p: { name: string }) => p.name === "hex");
  assert.equal(hex.state, "on");
  assert.equal(hex.on, true);
});

test("PUT with unknown name returns 404", async (t) => {
  const api = await apiFor(t);

  const r = await api.call("PUT", "/api/plugins", { name: "garden-log", on: true });

  assert.equal(r.status, 404);
});

test("PUT with unknown setup key returns 400", async (t) => {
  const api = await apiFor(t);

  const r = await api.call("PUT", "/api/plugins", {
    name: "hex",
    setup: { colour: "red" },
  });

  assert.equal(r.status, 400);
});

test("PUT with non-boolean on returns 400", async (t) => {
  const api = await apiFor(t);

  const r = await api.call("PUT", "/api/plugins", {
    name: "hex",
    on: "yes",
  });

  assert.equal(r.status, 400);
});
