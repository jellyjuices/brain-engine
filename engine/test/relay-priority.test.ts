import { mock, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { pull, saveItem, type PendingItem } from "../src/capture/pull.ts";
import { sortCapture } from "../src/capture/file.ts";
import { loadAll } from "../src/core/files.ts";
import { splitPriorityToken, withPriorityToken } from "../shared/line/index.ts";
import { apiBrain } from "./api-helpers.ts";

const SHED = "projects/garden-shed.md";
const RELAY = { url: "https://relay.example", token: "relay-4f9c2a7e1b" };

const roofer = (root: string) =>
  readFileSync(join(root, SHED), "utf8")
    .split("\n")
    .filter((line) => line.includes("Call the roofer"));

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
  { name: "a low token in the text", text: "Call the roofer · priority low", priority: undefined, line: "- [ ] Call the roofer · due 2026-12-01 · priority low" },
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
    sortCapture(root, loadAll(root), `inbox/${capture}`, SHED, { kind: "date", due: "2026-12-01" });
    assert.deepEqual(roofer(root), [c.line]);
  });
}

test("a relay item with the token in its text leaves the inbox note without the token", async (t) => {
  t.after(() => mock.restoreAll());
  const root = apiBrain();
  relayHolds([relayItem("Call the roofer · priority high")]);
  await pull(root, RELAY);
  const [capture] = readdirSync(join(root, "inbox"));
  const note = readFileSync(join(root, "inbox", capture!), "utf8");
  assert.deepEqual(
    [note.includes("priority: high"), note.includes("· priority")],
    [true, false],
  );
});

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
