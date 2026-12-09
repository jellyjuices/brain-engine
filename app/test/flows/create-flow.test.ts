import { beforeEach, describe, expect, it, vi } from "vitest";
import { saveJournal, saveNote } from "@/flows/create-flow.ts";
import type { StoredNote } from "@/lib/notes/model.ts";

import { rememberUndoId } from "@/lib/sync/undo-ids.ts";
import { copy } from "@/content/index.ts";

const queueNoteEntry = vi.hoisted(() => vi.fn());
const queueJournal = vi.hoisted(() => vi.fn());

vi.mock("@/lib/sync/writes.ts", async (original) => ({
  ...(await original<object>()),
  queueNoteEntry,
  queueJournal,
}));
vi.mock("@/lib/sync/outbox.ts", () => ({
  flush: vi.fn(() => Promise.resolve({ sent: ["n1", "j1"], dropped: [], left: 0 })),
  has: vi.fn(() => Promise.resolve(false)),
}));
vi.mock("@/lib/sync/sync.ts", () => ({
  syncNow: vi.fn(() => Promise.resolve()),
  syncState: () => ({ offline: false }),
}));
vi.mock("@/components/toast/toast-store.ts", () => ({ toast: vi.fn() }));

import { toast } from "@/components/toast/toast-store.ts";

const alex: StoredNote = {
  path: "people/alex-sample.md",
  type: "Person",
  title: "Alex Sample",
  description: "",
  tags: [],
  status: "",
  modified: "2026-11-19",
  meta: {},
  body: "",
  hash: "a1",
};

beforeEach(() => {
  vi.clearAllMocks();
  queueNoteEntry.mockResolvedValue({
    id: "n1",
    kind: "note-entry",
    payload: {},
    created_at: "now",
  });
  queueJournal.mockResolvedValue({ id: "j1", kind: "journal", payload: {}, created_at: "now" });
});

describe("saveJournal", () => {
  it("the toast names the day of the entry", async () => {
    await saveJournal({ title: "A slow Sunday", text: "Long walk.", date: "2026-11-15" });

    expect(toast).toHaveBeenCalledWith("Saved to journal, Nov 15", {});
  });
});

describe("saveNote", () => {
  it("makes no journal note", async () => {
    await saveNote("Likes tea, not coffee.", alex, "2026-11-19");

    expect(queueJournal).not.toHaveBeenCalled();
  });

  it("the toast names the person the note joined and offers Undo", async () => {
    rememberUndoId("n1", { undo_id: "u1" });

    await saveNote("Likes tea, not coffee.", alex, "2026-11-19");

    expect(toast).toHaveBeenCalledWith(copy.sort.addedTo("Alex Sample"), {
      actions: [{ label: copy.common.undo, onClick: expect.any(Function) }],
    });
  });
});
