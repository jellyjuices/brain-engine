import "fake-indexeddb/auto";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts, toastSnapshot } from "@/components/toast/toast-store.ts";
import { moveLineTo } from "@/flows/line-flow.ts";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { flush, list, remove } from "@/lib/sync/outbox.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { makeTodo } from "@/lib/notes/todos.ts";
import { note, unlockTestVault } from "../helpers.ts";

const line = "- [ ] Buy tomato stakes";
const garden = note("places/garden.md", `# To-dos\n\n${line}\n`, {
  title: "Garden",
  type: "Place",
});
const shed = note("places/shed.md", "", { title: "Shed", type: "Place" });
const todo = makeTodo({ text: "Buy tomato stakes", path: garden.path, subject: "Garden" });

beforeAll(unlockTestVault);

beforeEach(async () => {
  await clearStore();
  await putNotes([garden, shed]);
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

describe("moving a filed line", () => {
  it("sends the move and the toast names the subject with a link", async () => {
    await moveLineTo(todo, shed);
    expect(bodies("/api/move-line")).toEqual([{ path: garden.path, line, into: shed.path }]);
    const toast = toastSnapshot()[0];
    expect(toast?.message).toBe("Moved to Shed");
    expect(toast?.href).toBe("/note/places/shed.md");
  });

  it("Undo asks the home server to undo it", async () => {
    await moveLineTo(todo, shed);
    toastSnapshot()[0]
      ?.actions.find((a) => a.label === "Undo")
      ?.onClick();
    await vi.waitFor(async () => {
      await flush();
      expect(bodies("/api/undo")).toEqual([{ id: "u1" }]);
    });
  });

  it("says so when the line is gone", async () => {
    await moveLineTo({ ...todo, text: "Gone" }, shed);
    expect(bodies("/api/move-line")).toEqual([]);
    expect(toastSnapshot()[0]?.tone).toBe("error");
  });
});
