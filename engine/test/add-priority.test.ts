import assert from "node:assert/strict";
import { test, mock } from "node:test";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { withApi, apiBrain } from "./api-helpers.ts";
import { pull, saveItem, type PendingItem } from "../src/capture/pull.ts";
import { sortCapture } from "../src/capture/file.ts";
import { loadAll } from "../src/core/files.ts";
import { splitPriorityToken, withPriorityToken } from "../shared/line/index.ts";

const SHED = "projects/garden-shed.md";
const roofer = (root: string) =>
  readFileSync(join(root, SHED), "utf8")
    .split("\n")
    .filter((line) => line.includes("Call the roofer"));

test("add with high priority writes the to-do line in the shared format", () =>
  withApi(async (a) => {
    await a.call("POST", "/api/add", { client_id: "p1", text: "Call the roofer", kind: "todo", into: SHED, priority: "high" });
    assert.deepEqual(roofer(a.root), ["- [ ] Call the roofer · priority high"]);
  }));

for (const route of ["/api/add", "/api/inbox"]) {
  test(`${route} with a priority it does not know is 400 and writes nothing`, () =>
    withApi(async (a) => {
      const r = await a.call("POST", route, { client_id: "p2", text: "Call the roofer", kind: "todo", into: SHED, priority: "urgent" });
      assert.deepEqual([r.status, roofer(a.root)], [400, []]);
    }));
}

test("an inbox add keeps its priority until it is sorted into a to-do", () =>
  withApi(async (a) => {
    const held = await a.call("POST", "/api/inbox", { client_id: "p3", text: "Call the roofer", priority: "high" });
    await a.call("POST", "/api/sort", { path: held.data.path, into: SHED, when: "2026-12-01" });
    assert.deepEqual(roofer(a.root), ["- [ ] Call the roofer · due 2026-12-01 · priority high"]);
  }));

const RELAY = { url: "https://relay.example", token: "relay-4f9c2a7e1b" };

function relayHolds(items: PendingItem[]) {
  mock.method(globalThis, "fetch", async (url: string) => new Response(JSON.stringify(url.endsWith("/relay/pending") ? { items } : {})));
}

const relayItem = (text: string, priority?: "high" | "low"): PendingItem => ({
  client_id: "3f2a9c1e-7b64-4d0a-9e55-1c8d2b7a6f40",
  created_at: "2026-11-05T09:00:00",
  text,
  tags: [],
  ...(priority && { priority }),
});

const cases = [
  { name: "the token in the text", text: "Call the roofer · priority high", priority: undefined, line: "- [ ] Call the roofer · due 2026-12-01 · priority high" },
  { name: "both the field and the token", text: "Call the roofer · priority high", priority: "high" as const, line: "- [ ] Call the roofer · due 2026-12-01 · priority high" },
  { name: "no priority", text: "Call the roofer", priority: undefined, line: "- [ ] Call the roofer · due 2026-12-01" },
];

for (const c of cases) {
  test(`a relay item with ${c.name} pulls, then sorts into one matching to-do line`, async (t) => {
    t.after(() => mock.restoreAll());
    const root = apiBrain();
    relayHolds([relayItem(c.text, c.priority)]);
    await pull(root, RELAY);
    const [capture] = readdirSync(join(root, "inbox"));
    assert.doesNotMatch(readFileSync(join(root, "inbox", capture!), "utf8"), /· priority/);
    sortCapture(root, loadAll(root), `inbox/${capture}`, SHED, { kind: "date", due: "2026-12-01" });
    assert.deepEqual(roofer(root), [c.line]);
  });
}

test("an item filed straight onto a note keeps its token as one priority", () => {
  const root = apiBrain();
  const saved = saveItem(root, { ...relayItem("Call the roofer · priority high"), kind: "todo", into: SHED, priority: "high" });
  assert.deepEqual([saved.saved, roofer(root)], ["filed", ["- [ ] Call the roofer · priority high"]]);
});

test("splitPriorityToken takes the token out of the text and withPriorityToken adds one", () => {
  assert.deepEqual(splitPriorityToken("Call the roofer · priority high"), { text: "Call the roofer", priority: "high" });
  assert.deepEqual(splitPriorityToken("Call the roofer · priority urgent"), { text: "Call the roofer · priority urgent" });
  assert.equal(withPriorityToken("Call the roofer · priority low", "high"), "Call the roofer · priority high");
  assert.equal(withPriorityToken("Call the roofer"), "Call the roofer");
});
