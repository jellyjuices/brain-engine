import "fake-indexeddb/auto";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { go } from "@/lib/platform/router.ts";
import { clearStore, allNotes } from "@/lib/storage/store.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { NoteScreen } from "@/screens/note/note.tsx";
import { copy } from "@/content/index.ts";
import { unlockTestVault } from "../../helpers.ts";
import { reply } from "../../shell/shell-setup.tsx";

const PATH = "sources/intake/2026-10-01.md";

beforeAll(unlockTestVault);

beforeEach(async () => {
  resetSyncState();
  await clearStore();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("a raw talk opens with no menu, no edit on tap and no copy on this device", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(() => Promise.resolve(reply(200, { path: PATH, body: "**A:** Family first." }))),
  );
  go(`/note/${PATH}`);
  render(<NoteScreen />);
  await userEvent.click(await screen.findByText("Family first."));
  expect(screen.queryByRole("button", { name: copy.notes.options })).toBeNull();
  expect(screen.queryByRole("textbox")).toBeNull();
  expect(location.search).toBe("");
  expect(await allNotes()).toEqual([]);
});
