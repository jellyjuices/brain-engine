import "fake-indexeddb/auto";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts, toastSnapshot } from "@/components/toast/toast-store.ts";
import { tagLineTo } from "@/flows/line-flow.ts";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { list, remove } from "@/lib/sync/outbox.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { makeTodo } from "@/lib/notes/todos.ts";
import { note, unlockTestVault } from "../helpers.ts";

const line = "- [ ] Buy tomato stakes #garden #spring";
const garden = note("places/garden.md", `# To-dos\n\n${line}\n`, {
  title: "Garden",
  type: "Place",
});
const shed = note("places/shed.md", "", { title: "Shed", type: "Place" });
const todo = makeTodo({
  text: "Buy tomato stakes #garden #spring",
  path: garden.path,
  subject: "Garden",
});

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

describe("tagging a filed line", () => {
  it("sends the add and remove and shows the toast with Undo", async () => {
    await tagLineTo(todo, ["garden", "Errand"]);
    expect(bodies("/api/tags")).toEqual([
      { path: garden.path, line, add: ["Errand"], remove: ["spring"] },
    ]);
    const toast = toastSnapshot()[0];
    expect(toast?.message).toBe("Tags saved");
    expect(toast?.actions?.some((a) => a.label === "Undo")).toBe(true);
  });

  it("sends nothing when tags are the same", async () => {
    await tagLineTo(todo, ["garden", "spring"]);
    expect(bodies("/api/tags")).toEqual([]);
  });

  it("toasts an error when the line is gone", async () => {
    await tagLineTo({ ...todo, text: "Gone" }, ["garden"]);
    expect(bodies("/api/tags")).toEqual([]);
    expect(toastSnapshot()[0]?.tone).toBe("error");
  });
});
