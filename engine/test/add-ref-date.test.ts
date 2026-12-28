import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { withApi } from "./api-helpers.ts";

const ALEX = "people/alex-sample.md";
const SHED = "projects/garden-shed.md";
const FULL = "2026-12-20 Call @Alex about the visit";
const holds = (root: string, path: string, words: string) => readFileSync(join(root, path), "utf8").includes(words);

test("/api/inbox files an add with a date and an @name into that person at once", () =>
  withApi(async (a) => {
    const r = await a.call("POST", "/api/inbox", { client_id: "r1", text: FULL });
    assert.equal(r.data.saved, "filed");
    assert.equal(r.data.path, ALEX);
    assert.ok(holds(a.root, ALEX, "about the visit"));
  }));

test("/api/inbox files an add with an inline date and no kind as a dated to-do", () =>
  withApi(async (a) => {
    await a.call("POST", "/api/inbox", { client_id: "s1", text: FULL });
    assert.match(readFileSync(join(a.root, ALEX), "utf8"), /^- \[ \] .*about the visit.*due 2026-12-20/m);
  }));

test("/api/inbox keeps an add with a date and the fact kind as a note line", () =>
  withApi(async (a) => {
    await a.call("POST", "/api/inbox", { client_id: "s2", text: FULL, kind: "fact" });
    assert.doesNotMatch(readFileSync(join(a.root, ALEX), "utf8"), /^- \[ \] .*about the visit/m);
  }));

test("/api/inbox files an add with a date and the to-do kind as a dated to-do", () =>
  withApi(async (a) => {
    await a.call("POST", "/api/inbox", { client_id: "s3", text: FULL, kind: "todo" });
    assert.match(readFileSync(join(a.root, ALEX), "utf8"), /^- \[ \] .*about the visit.*due 2026-12-20/m);
  }));

test("/api/inbox files an add with a date and a subject link into that subject at once", () =>
  withApi(async (a) => {
    const r = await a.call("POST", "/api/inbox", { client_id: "r2", text: "Pay the deposit [Garden shed](../projects/garden-shed.md) 2026-12-20" });
    assert.equal(r.data.saved, "filed");
    assert.equal(r.data.path, SHED);
    assert.ok(holds(a.root, SHED, "Pay the deposit"));
  }));

test("/api/inbox holds an add with only a date in the inbox", () =>
  withApi(async (a) => {
    const r = await a.call("POST", "/api/inbox", { client_id: "r3", text: "2026-12-20 Buy a rake" });
    assert.equal(r.data.saved, "inbox");
  }));

test("/api/inbox holds an add with only a reference in the inbox", () =>
  withApi(async (a) => {
    const r = await a.call("POST", "/api/inbox", { client_id: "r4", text: "Call @Alex about the visit" });
    assert.equal(r.data.saved, "inbox");
  }));

test("/api/inbox files an add with a When word prefix and an @name at once", () =>
  withApi(async (a) => {
    const r = await a.call("POST", "/api/inbox", { client_id: "r5", text: "tomorrow: Call @Alex" });
    assert.equal(r.data.saved, "filed");
    assert.equal(r.data.path, ALEX);
  }));

test("/api/inbox holds an add whose @name matches no note", () =>
  withApi(async (a) => {
    const r = await a.call("POST", "/api/inbox", { client_id: "r6", text: "2026-12-20 Call @Zed" });
    assert.equal(r.data.saved, "inbox");
  }));

test("/api/inbox holds an add whose link is a web address", () =>
  withApi(async (a) => {
    const r = await a.call("POST", "/api/inbox", { client_id: "r7", text: "Read [the shed guide](https://example.com/shed) 2026-12-20" });
    assert.equal(r.data.saved, "inbox");
  }));

test("/api/inbox skips a retry of a full add with the same client_id", () =>
  withApi(async (a) => {
    await a.call("POST", "/api/inbox", { client_id: "r8", text: FULL });
    const again = await a.call("POST", "/api/inbox", { client_id: "r8", text: FULL });
    assert.equal(again.data.saved, "skipped");
  }));

test("/api/add files an add with a date and an @name into that person", () =>
  withApi(async (a) => {
    const r = await a.call("POST", "/api/add", { client_id: "r9", text: FULL });
    assert.equal(r.data.saved, "filed");
    assert.equal(r.data.path, ALEX);
    assert.ok(holds(a.root, ALEX, "about the visit"));
  }));
