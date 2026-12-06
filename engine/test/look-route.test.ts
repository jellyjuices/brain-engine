import { test } from "node:test";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { apiFor } from "./api-helpers.ts";

const VALID_LOOK = {
  version: 1,
  brand: { name: "Ottilie", glyph: "lobes", lookName: "Honey Butter Oats" },
  palette: { accent: { hue: 62, chroma: 1.3 }, neutralHue: 62 },
  radius: { step: 1 },
  shape: { set: "polygons", softness: 2 },
  type: { display: "barlow-condensed" },
  mode: "dark",
};

test("GET with no file returns null", async (t) => {
  const api = await apiFor(t);

  const r = await api.call("GET", "/api/look");

  assert.equal(r.status, 200);
  assert.equal(r.data.look, null);
});

test("PUT then GET returns the same pack", async (t) => {
  const api = await apiFor(t);

  const put = await api.call("PUT", "/api/look", VALID_LOOK);

  assert.equal(put.status, 200);
  assert.deepEqual(put.data.look, VALID_LOOK);

  const get = await api.call("GET", "/api/look");

  assert.equal(get.status, 200);
  assert.deepEqual(get.data.look, VALID_LOOK);
});

test("a bad radius.step gives 400 and writes nothing", async (t) => {
  const api = await apiFor(t);

  const badLook = { ...VALID_LOOK, radius: { step: 9 } };
  const r = await api.call("PUT", "/api/look", badLook);

  assert.equal(r.status, 400);

  const get = await api.call("GET", "/api/look");

  assert.equal(get.data.look, null);
});

test("one POST /api/undo after a PUT removes the file", async (t) => {
  const api = await apiFor(t);

  const put = await api.call("PUT", "/api/look", VALID_LOOK);

  assert.equal(put.status, 200);

  const undo = await api.call("POST", "/api/undo");

  assert.equal(undo.status, 200);

  const get = await api.call("GET", "/api/look");

  assert.equal(get.data.look, null);
});
