import "fake-indexeddb/auto";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts, toastSnapshot } from "@/components/toast/toast-store.ts";
import { openNoteOptions, tagNoteTo } from "@/flows/note-tags-flow.ts";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { list, remove } from "@/lib/sync/outbox.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { note, unlockTestVault } from "../helpers.ts";

const openEditor = vi.hoisted(() => vi.fn());
const requestAdd = vi.hoisted(() => vi.fn());
const deleteNote = vi.hoisted(() => vi.fn());
const back = vi.hoisted(() => vi.fn());
const noteOptionsSheet = vi.hoisted(() => vi.fn());

vi.mock("@/flows/edit-flow.ts", () => ({ openEditor }));
vi.mock("@/components/add-panel/add-request.ts", () => ({ requestAdd }));
vi.mock("@/flows/delete-note-flow.ts", () => ({ deleteNote }));
vi.mock("@/lib/platform/router.ts", async (original) => {
  const mod = await original<typeof import("@/lib/platform/router.ts")>();
  return { ...mod, back };
});
vi.mock("@/components/note-options-sheet/note-options-sheet.tsx", () => ({ noteOptionsSheet }));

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

describe("openNoteOptions menu answers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    deleteNote.mockResolvedValue(true);
  });

  it.each([
    ["edit", openEditor, [shed.path]],
    ["add", requestAdd, [{ into: shed.path }]],
    ["delete", deleteNote, [shed]],
  ])("the %s answer calls its action", async (kind, action, args) => {
    noteOptionsSheet.mockResolvedValue({ kind });

    await openNoteOptions(shed);

    expect(action).toHaveBeenCalledWith(...args);
  });

  it("delete goes back once the note is gone", async () => {
    noteOptionsSheet.mockResolvedValue({ kind: "delete" });

    await openNoteOptions(shed);

    expect(back).toHaveBeenCalledOnce();
  });
});
