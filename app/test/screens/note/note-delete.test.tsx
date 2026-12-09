import "fake-indexeddb/auto";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts } from "@/components/toast/toast-store.ts";
import { Toasts } from "@/components/toast/toasts.tsx";
import { clearStore, getNote, putNotes } from "@/lib/storage/store.ts";
import { resetChanges } from "@/lib/sync/changes.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { NoteRead } from "@/screens/note/note-read.tsx";
import { copy } from "@/content/index.ts";
import { note, unlockTestVault } from "../../helpers.ts";

const SAM = note("people/sam-lee.md", "Sam.", { title: "Sam Lee", type: "Person" });
const GONE = "people/nobody.md";
const UNDO = new RegExp(`^${copy.common.undo}`);

beforeAll(unlockTestVault);

beforeEach(async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(() => Promise.reject(new TypeError("offline"))),
  );
  resetChanges();
  resetSyncState();
  registerWrites();
  await clearStore();
  await putNotes([SAM]);
});

afterEach(async () => {
  await userEvent.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  cleanup();
  clearToasts();
  vi.unstubAllGlobals();
});

function watchMissingWords() {
  const seen: string[] = [];
  const observer = new MutationObserver(() => {
    if (document.body.textContent?.includes(copy.notes.missingTitle)) seen.push("shown");
  });
  observer.observe(document.body, { subtree: true, childList: true, characterData: true });
  return { seen, stop: () => observer.disconnect() };
}

async function deleteFromPage(path: string) {
  render(
    <>
      <NoteRead path={path} />
      <Toasts />
    </>,
  );
  const user = userEvent.setup({ delay: null });
  await user.click(await screen.findByRole("button", { name: copy.notes.options }));
  await user.click(await screen.findByRole("button", { name: copy.notes.delete }));
  await user.click(await screen.findByRole("button", { name: copy.notes.delete }));
  return user;
}

describe("deleting a note from its page", () => {
  it("never shows the not-on-this-device words while the app goes back", async () => {
    const watch = watchMissingWords();
    await deleteFromPage(SAM.path);
    await screen.findByRole("button", { name: UNDO });
    await waitFor(async () => expect(await getNote(SAM.path)).toBeUndefined());
    watch.stop();
    expect(watch.seen).toEqual([]);
    expect(screen.queryByText(copy.notes.missingTitle)).toBeNull();
  });

  it("still shows the words for a note that is not on this device", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(new Response("{}", { status: 404 }))),
    );
    render(<NoteRead path={GONE} />);
    expect(await screen.findByText(copy.notes.missingTitle)).toBeVisible();
  });

  it("Undo brings the note back and its page works again", async () => {
    const user = await deleteFromPage(SAM.path);
    await user.click(await screen.findByRole("button", { name: UNDO }));
    await waitFor(async () => expect(await getNote(SAM.path)).toBeDefined());
    cleanup();
    render(<NoteRead path={SAM.path} />);
    expect(await screen.findByRole("button", { name: copy.notes.options })).toBeVisible();
    expect(screen.queryByText(copy.notes.missingTitle)).toBeNull();
  });
});
