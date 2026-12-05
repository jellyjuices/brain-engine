import "fake-indexeddb/auto";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts, toastSnapshot } from "@/components/toast/toast-store.ts";
import { tagNoteTo } from "@/flows/note-tags-flow.ts";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { list, remove } from "@/lib/sync/outbox.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { note, unlockTestVault } from "../helpers.ts";

const shed = note("projects/garden-shed.md", "Cedar lasts longer than pine. #wood\n", {
  title: "Garden shed",
  type: "Project",
  tags: ["garden"],
});

beforeAll(unlockTestVault);

beforeEach(async () => {
  await clearStore();
  await putNotes([shed]);
  for (const item of await list()) await remove(item.id);
  clearToasts();
  resetSyncState();
  registerWrites();
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(JSON.stringify({ undo_id: "u1" }))),
  );
});

function bodies(path: string) {
  const calls = (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls as [
    string,
    RequestInit,
  ][];
  return calls.filter(([p]) => p === path).map(([, init]) => JSON.parse(String(init.body)));
}

describe("tagging a note", () => {
  it("sends the add and remove with no line, and toasts with Undo", async () => {
    await tagNoteTo(shed, ["garden", "spring"]);
    expect(bodies("/api/tags")).toEqual([{ path: shed.path, add: ["spring"], remove: ["wood"] }]);
    const toast = toastSnapshot()[0];
    expect(toast?.message).toBe("Tags saved");
    expect(toast?.actions?.some((a) => a.label === "Undo")).toBe(true);
  });

  it("sends nothing when the tags are the same", async () => {
    await tagNoteTo(shed, ["wood", "garden"]);
    expect(bodies("/api/tags")).toEqual([]);
  });
});
