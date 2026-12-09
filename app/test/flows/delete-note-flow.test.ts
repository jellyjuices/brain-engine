import "fake-indexeddb/auto";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const sheets = vi.hoisted(() => ({ answer: "delete" as string | null, asked: [] as string[] }));

vi.mock("@/components/sheet/confirm-sheet.tsx", () => ({
  confirmSheet: vi.fn(async (title: string, _body: string, choices: { id: string }[]) => {
    sheets.asked.push(title);
    return sheets.answer ?? choices.at(-1)!.id;
  }),
}));

import { clearToasts, toastSnapshot } from "@/components/toast/toast-store.ts";
import { canDeleteNote, deleteNote } from "@/flows/delete-note-flow.ts";
import { clearStore, getNote, putNotes } from "@/lib/storage/store.ts";
import { flush, list, remove } from "@/lib/sync/outbox.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { note, unlockTestVault } from "../helpers.ts";

const sam = note("people/sam-lee.md", "Sam.", { title: "Sam Lee", type: "Person" });

beforeAll(unlockTestVault);

beforeEach(async () => {
  sheets.answer = "delete";
  sheets.asked = [];
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
  await clearStore();
  for (const item of await list()) await remove(item.id);
  clearToasts();
  resetSyncState();
  registerWrites();
  await putNotes([sam]);
});

function calls() {
  return (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls as [string, RequestInit][];
}

describe("deleting a person, place or thing", () => {
  it("only offers it for a person, a place, a thing or a journal", () => {
    expect(canDeleteNote(sam)).toBe(true);
    expect(canDeleteNote(note("journal/day.md", "", { type: "Journal" }))).toBe(true);
    expect(canDeleteNote(note("goals/x.md", "", { type: "Goal" }))).toBe(false);
  });

  it("asks by name first, and Cancel leaves it alone", async () => {
    sheets.answer = "cancel";
    expect(await deleteNote(sam)).toBe(false);
    expect(sheets.asked).toEqual(["Delete Sam Lee?"]);
    expect(await getNote(sam.path)).toBeDefined();
    expect(await list()).toEqual([]);
  });

  it("sends the delete, names it in the toast and offers Undo", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ undo_id: "ab12" }))),
    );
    expect(await deleteNote(sam)).toBe(true);
    await flush();
    expect(calls().find(([p]) => p.startsWith("/api/notes/people"))?.[1].method).toBe("DELETE");
    expect(await getNote(sam.path)).toBeUndefined();
    const toast = toastSnapshot()[0];
    expect(toast?.message).toBe("Deleted Sam Lee");
    expect(toast?.actions.map((a) => a.label)).toContain("Undo");
  });

  it("offline, Undo cancels the queued delete and brings the note back", async () => {
    await deleteNote(sam);
    expect(await list()).toHaveLength(1);
    toastSnapshot()
      .at(0)
      ?.actions.find((a) => a.label === "Undo")
      ?.onClick();
    await vi.waitFor(async () => expect(await list()).toEqual([]));
    await vi.waitFor(async () => expect(await getNote(sam.path)).toBeDefined());
  });
});

describe("deleting with links", () => {
  it("offers a third choice when another note links to it", async () => {
    const linker = note("people/other.md", "See [Sam Lee](sam-lee.md).", {
      title: "Other",
      type: "Person",
    });
    await putNotes([linker]);
    sheets.answer = "links";
    expect(await deleteNote(sam)).toBe(true);
    await flush();
    const call = calls().find(([p]) => p.startsWith("/api/notes/people"));
    expect(call?.[1].method).toBe("DELETE");
    expect(JSON.parse(call![1].body as string)).toEqual({ links: true });
  });

  it("plain Delete has no links flag", async () => {
    const linker = note("people/other.md", "See [Sam Lee](sam-lee.md).", {
      title: "Other",
      type: "Person",
    });
    await putNotes([linker]);
    sheets.answer = "delete";
    expect(await deleteNote(sam)).toBe(true);
    await flush();
    const call = calls().find(([p]) => p.startsWith("/api/notes/people"));
    expect(call?.[1].method).toBe("DELETE");
    expect(call![1].body).toBeUndefined();
  });
});
