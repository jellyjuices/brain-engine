import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { withApi } from "./api-helpers.ts";

const general = (root: string) => readFileSync(join(root, "areas/general.md"), "utf8");

test("win: goes under a new # Wins in General once per client id, and Undo takes it back", () => withApi(async (a) => {
  const before = general(a.root);
  const send = () => a.call("POST", "/api/wins", { text: "Ran to the lake.", date: "2026-11-14", client_id: "w1" });
  const first = await send();
  const again = await send();
  assert.deepEqual([first.status, first.data.created, again.data.created], [200, true, false]);
  assert.ok(general(a.root).endsWith("\n\n# Wins\n\n- 2026-11-14 · Ran to the lake.\n"), general(a.root));
  assert.equal(general(a.root).split("Ran to the lake.").length, 2);
  assert.equal((await a.call("POST", "/api/undo", { id: first.data.undo_id })).status, 200);
  assert.equal(general(a.root), before);
}));

test("win: an empty text or a day that does not exist is 400 and writes nothing", () => withApi(async (a) => {
  const before = general(a.root);
  const status = async (body: object) => (await a.call("POST", "/api/wins", { client_id: "w2", ...body })).status;
  assert.deepEqual([await status({ text: "  " }), await status({ text: "Slept well.", date: "2026-02-30" })], [400, 400]);
  assert.equal(general(a.root), before);
}));
