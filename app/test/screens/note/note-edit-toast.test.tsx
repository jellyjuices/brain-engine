import "fake-indexeddb/auto";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts, toastSnapshot } from "@/components/toast/toast-store.ts";
import { clearStore, getNote, putNotes } from "@/lib/storage/store.ts";
import { list } from "@/lib/sync/outbox.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { NoteEdit } from "@/screens/note/note-edit.tsx";
import { SEND_MS } from "@/screens/note/use-note-save.ts";
import { fakeTimeouts, fixture, unlockTestVault } from "../../helpers.ts";
import { typeMore } from "../../live-box.ts";

function fitness(body: string) {
  return { ...fixture()[0]!, body };
}

beforeAll(unlockTestVault);
afterEach(cleanup);
beforeEach(async () => {
  await clearStore();
  clearToasts();
  resetSyncState();
  registerWrites();
});

describe("note edit toast", () => {
  const FITNESS = fitness("Sample text three times a week.");

  beforeEach(async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({}))),
    );
    await putNotes([FITNESS]);
  });

  it("names the note the edit was saved to", async () => {
    const view = render(<NoteEdit note={FITNESS} />);
    typeMore(await screen.findByRole("textbox", { name: "Edit note" }), " More on Sunday.");

    view.unmount();

    await vi.waitFor(() =>
      expect(toastSnapshot().map((t) => t.message)).toEqual([`Saved to ${FITNESS.title}`]),
    );
  });
});

describe("note edit undo after sends", () => {
  const FITNESS = fitness("Sample text.");
  let puts: string[];

  beforeEach(async () => {
    puts = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init?: RequestInit) => {
        const body = JSON.parse(String(init?.body ?? "{}")) as { body?: string };
        if (init?.method === "PUT" && body.body !== undefined) puts.push(body.body);
        return new Response(
          JSON.stringify({ ...FITNESS, body: body.body, hash: `sha-${puts.length}` }),
        );
      }),
    );
    await putNotes([FITNESS]);
  });

  it("one Undo puts back the text from before the edit, after two sends", async () => {
    fakeTimeouts();
    const view = render(<NoteEdit note={FITNESS} />);
    const box = await screen.findByRole("textbox", { name: "Edit note" });
    typeMore(box, " Rest on Sunday.");
    await vi.advanceTimersByTimeAsync(SEND_MS);
    typeMore(box, " Walk on Monday.");
    await vi.advanceTimersByTimeAsync(SEND_MS);
    vi.useRealTimers();
    view.unmount();
    await vi.waitFor(() => expect(toastSnapshot()).toHaveLength(1));

    toastSnapshot()[0]
      ?.actions.find((a) => a.label === "Undo")
      ?.onClick();

    await vi.waitFor(() =>
      expect(puts).toEqual([
        "Sample text. Rest on Sunday.",
        "Sample text. Rest on Sunday. Walk on Monday.",
        "Sample text.",
      ]),
    );
  });
});

describe("note edit undo", () => {
  const FITNESS = fitness("Sample text.");

  beforeEach(async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new TypeError("offline"))),
    );
    await putNotes([FITNESS]);
  });

  it("an edit still waiting to send has Undo, and Undo takes it out of the outbox", async () => {
    const view = render(<NoteEdit note={FITNESS} />);
    typeMore(await screen.findByRole("textbox", { name: "Edit note" }), " More.");
    view.unmount();

    await vi.waitFor(() => expect(toastSnapshot()).toHaveLength(1));
    const undo = toastSnapshot()[0]?.actions.find((a) => a.label === "Undo");
    expect(await list()).toHaveLength(1);
    undo?.onClick();

    await vi.waitFor(async () => expect(await list()).toEqual([]));
    await vi.waitFor(async () => expect((await getNote(FITNESS.path))?.body).toBe("Sample text."));
  });
});
