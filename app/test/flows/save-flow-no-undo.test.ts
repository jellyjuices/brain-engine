import "fake-indexeddb/auto";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts, toastSnapshot } from "@/components/toast/toast-store.ts";
import { saveFlow } from "@/flows/save-flow.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { queueInbox, registerWrites } from "@/lib/sync/writes.ts";
import { copy } from "@/content/index.ts";
import { unlockTestVault } from "../helpers.ts";
import { emptyOutbox } from "../found-helpers.ts";

beforeAll(async () => {
  await unlockTestVault();
  registerWrites();
});

beforeEach(async () => {
  await emptyOutbox();
  clearToasts();
  resetSyncState();
  vi.stubGlobal("fetch", async (path: string) =>
    Response.json(path === "/api/inbox" ? { saved: true, undo_id: "4c1e" } : {}),
  );
});

describe("the done toast of a save the home server can undo", () => {
  it.each([
    ["offers Undo by default", {}, [copy.common.undo]],
    ["offers no Undo when the words say so", { undo: false }, []],
  ])("%s", async (_case, options, actions) => {
    await saveFlow(() => queueInbox("Renew the passport"), {
      message: "Nothing added",
      ...options,
    });

    expect(toastSnapshot().map((t) => [t.message, t.actions.map((a) => a.label)])).toEqual([
      ["Nothing added", actions],
    ]);
  });
});
