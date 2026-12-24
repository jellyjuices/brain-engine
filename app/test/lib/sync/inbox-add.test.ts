import "fake-indexeddb/auto";
import { beforeAll, beforeEach, expect, it, vi } from "vitest";
import { clearStore } from "@/lib/storage/store.ts";
import { resetChanges } from "@/lib/sync/changes.ts";
import { flush } from "@/lib/sync/outbox.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { queueInbox, registerWrites } from "@/lib/sync/writes.ts";
import { unlockTestVault } from "../../helpers.ts";

function sentBodies() {
  const calls = (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls as [
    string,
    RequestInit,
  ][];
  return calls.map(([, init]) => JSON.parse(String(init.body)));
}

beforeAll(unlockTestVault);

beforeEach(async () => {
  await clearStore();
  resetSyncState();
  resetChanges();
  registerWrites();
  vi.stubGlobal(
    "fetch",
    vi.fn().mockImplementation(async () => new Response("{}", { status: 200 })),
  );
});

it.each([
  { name: "high", priority: "high" as const, text: "Call the roofer · priority high" },
  { name: "low", priority: "low" as const, text: "Call the roofer · priority low" },
  { name: "no priority", priority: undefined, text: "Call the roofer" },
])("an inbox add with $name sends the text $text", async ({ priority, text }) => {
  await queueInbox("Call the roofer", undefined, [], priority);
  await flush();
  expect(sentBodies().map((body) => body.text)).toEqual([text]);
});

it("an inbox add whose text already holds the token sends one token", async () => {
  await queueInbox("Call the roofer · priority high", undefined, [], "high");
  await flush();
  expect(sentBodies().map((body) => body.text)).toEqual(["Call the roofer · priority high"]);
});

it("an inbox add with a from path sends it in the body", async () => {
  await queueInbox("Call the roofer", undefined, [], undefined, "resources/roof-quote.md");
  await flush();
  expect(sentBodies()[0].from).toBe("resources/roof-quote.md");
});

it("an inbox add without a from path omits the key", async () => {
  await queueInbox("Call the roofer");
  await flush();
  expect("from" in sentBodies()[0]).toBe(false);
});

it("a queued inbox add sends the goal it is toward", async () => {
  await queueInbox("Buy shoes", undefined, [], undefined, undefined, "goals/run.md");
  await flush();
  expect(sentBodies()[0].toward).toBe("goals/run.md");
});
