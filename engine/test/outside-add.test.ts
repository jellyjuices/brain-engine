import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { withApi } from "./api-helpers.ts";

const LINK = "https://figma.example/file/1";
const TEXT = `[Figma: Home](${LINK}) #figma`;

test("outside: add with client_id writes one line", () =>
  withApi(async (a) => {
    const r = await a.call("POST", "/api/add", { client_id: LINK, kind: "journal", text: TEXT });
    assert.equal(r.status, 200);
    assert.equal(r.data.saved, "journal");
    assert.equal(r.data.client_id, LINK);
    const path = r.data.path;
    const content = readFileSync(join(a.root, path), "utf8");
    assert.ok(content.includes(TEXT), `missing ${TEXT} in ${path}`);
  }));

test("outside: a second call with the same client_id adds nothing", () =>
  withApi(async (a) => {
    await a.call("POST", "/api/add", { client_id: LINK, kind: "journal", text: TEXT });
    const r2 = await a.call("POST", "/api/add", { client_id: LINK, kind: "journal", text: TEXT });
    assert.equal(r2.status, 200);
    assert.equal(r2.data.saved, "skipped");
  }));
