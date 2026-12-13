import "fake-indexeddb/auto";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { DRAFT_MS, readDraft, storeDraft } from "@/lib/storage/drafts.ts";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { list, remove } from "@/lib/sync/outbox.ts";
import { NoteEdit } from "@/screens/note/note-edit.tsx";
import { fakeTimeouts, fixture, unlockTestVault } from "../../helpers.ts";
import { typeMore } from "../../live-box.ts";
import userEvent from "@testing-library/user-event";
import { go } from "@/lib/platform/router.ts";
import { noteHref } from "@/lib/notes/model.ts";
import { copy } from "@/content/index.ts";
import { SEND_MS } from "@/screens/note/use-note-save.ts";

vi.mock("@/lib/platform/router.ts", async (original) => ({
  ...(await original<object>()),
  go: vi.fn(),
  back: vi.fn(),
}));

const FITNESS = { ...fixture()[0]!, body: "Sample text three times a week." };
const SAM = { ...fixture()[2]!, body: "Sample fact." };

beforeAll(unlockTestVault);
const SETTLE = { timeout: 4000 };
let leaving: string[];

afterEach(async () => {
  vi.useRealTimers();
  cleanup();
  await vi.waitFor(async () => expect(await sentBodies()).toEqual(leaving), SETTLE);
});
beforeEach(async () => {
  leaving = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(() => Promise.reject(new TypeError("offline"))),
  );
  await clearStore();
  await putNotes([FITNESS, SAM]);
  await Promise.all((await list()).map((item) => remove(item.id)));
});

async function sentBodies() {
  return (await list()).map((item) => (item.payload as { body: string }).body);
}

async function editWith(text: string, note = FITNESS) {
  const view = render(<NoteEdit note={note} />);
  leaving.push(note.body + text);
  typeMore(await screen.findByRole("textbox", { name: "Edit note" }), text);
  return view;
}

describe("note edit autosave", () => {
  it("has a Done button and no save or cancel button", async () => {
    render(<NoteEdit note={FITNESS} />);
    expect([
      (await screen.findByRole("button", { name: copy.common.done })).textContent,
      screen.queryByRole("button", { name: /Save|Cancel/ }),
    ]).toEqual([copy.common.done, null]);
  });

  it("the box holds the note text when it first shows", async () => {
    const seen: string[] = [];
    const watch = new MutationObserver(() => {
      const box = document.querySelector('[aria-label="Edit note"]');
      if (box && seen.length === 0) seen.push(box.textContent ?? "");
    });
    watch.observe(document.body, { childList: true, subtree: true });
    render(<NoteEdit note={FITNESS} />);
    await screen.findByRole("textbox", { name: "Edit note" });
    watch.disconnect();
    expect(seen).toEqual([FITNESS.body]);
  });

  it("Done leaves the editor", async () => {
    const user = userEvent.setup({ delay: null });
    const view = await editWith(" More text on Sunday.");
    await user.click(screen.getByRole("button", { name: copy.common.done }));
    expect(go).toHaveBeenCalledWith(noteHref(FITNESS.path));
    view.unmount();
  });

  it("the header says Saving while you type, then Saved on this device", async () => {
    fakeTimeouts();
    await editWith(" More text on Sunday.");
    const saving = screen.getByText(copy.notes.saveState.saving).textContent;
    await vi.advanceTimersByTimeAsync(DRAFT_MS);
    vi.useRealTimers();
    expect([saving, (await screen.findByText(copy.notes.saveState.kept)).textContent]).toEqual([
      copy.notes.saveState.saving,
      copy.notes.saveState.kept,
    ]);
  });

  it("keeps the edit on the phone after a pause", async () => {
    fakeTimeouts();
    await editWith(" More text on Sunday.");
    await vi.advanceTimersByTimeAsync(DRAFT_MS);
    vi.useRealTimers();
    await vi.waitFor(
      async () =>
        expect(await readDraft(FITNESS.path)).toEqual({
          text: "Sample text three times a week. More text on Sunday.",
          tags: FITNESS.tags,
          base: FITNESS.hash,
        }),
      SETTLE,
    );
  });

  it("sends the edit when you leave the screen", async () => {
    const view = await editWith(" More text on Sunday.");
    view.unmount();
    await vi.waitFor(
      async () =>
        expect(await sentBodies()).toEqual([
          "Sample text three times a week. More text on Sunday.",
        ]),
      SETTLE,
    );
  });

  it("sends nothing when you leave without a change", async () => {
    const view = render(<NoteEdit note={FITNESS} />);
    await screen.findByRole("textbox", { name: "Edit note" });
    view.unmount();
    (await editWith(" More text on Fridays.", SAM)).unmount();
    await vi.waitFor(async () => expect(await sentBodies()).toHaveLength(1), SETTLE);
    expect(await sentBodies()).toEqual(["Sample fact. More text on Fridays."]);
  });

  it("sends the edit after a pause while you type", async () => {
    fakeTimeouts();
    await editWith(" More text on Sunday.");
    await vi.advanceTimersByTimeAsync(SEND_MS);
    vi.useRealTimers();
    await vi.waitFor(
      async () =>
        expect(await sentBodies()).toEqual([
          "Sample text three times a week. More text on Sunday.",
        ]),
      SETTLE,
    );
  });

  it("opens with the edit kept on the phone", async () => {
    await storeDraft(FITNESS.path, { text: "Rest day.", tags: [], base: FITNESS.hash });
    leaving = ["Rest day."];
    render(<NoteEdit note={FITNESS} />);
    await waitFor(() =>
      expect(screen.getByRole("textbox", { name: "Edit note" })).toHaveTextContent("Rest day."),
    );
  });
});
