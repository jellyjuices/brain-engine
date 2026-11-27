import "fake-indexeddb/auto";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, expect, vi } from "vitest";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { list, remove } from "@/lib/sync/outbox.ts";
import { NoteEdit } from "@/screens/note/note-edit.tsx";
import { fixture, note, unlockTestVault } from "../../helpers.ts";

const FITNESS = fixture()[0]!;

export function setupEdit() {
  beforeAll(unlockTestVault);
  afterEach(cleanup);
  beforeEach(async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new TypeError("offline"))),
    );
    await clearStore();
    await putNotes([
      ...fixture(),
      note("areas/money.md", "", { title: "Money", tags: ["money"] }),
      note("goals/save.md", "", { title: "Save for a trip", type: "Goal" }),
    ]);
    await Promise.all((await list()).map((item) => remove(item.id)));
  });
}

export async function openNote(body = "") {
  const view = render(<NoteEdit note={{ ...FITNESS, body }} />);
  const box = await screen.findByRole("textbox", { name: "Edit note" });
  await vi.waitFor(() => expect(box).toHaveFocus());
  return { view, box };
}

export async function sentBody(view: { unmount: () => void }) {
  view.unmount();
  return vi.waitFor(async () => {
    const [item] = await list();
    if (!item) throw new Error("nothing sent yet");
    return (item.payload as { body: string }).body;
  });
}
