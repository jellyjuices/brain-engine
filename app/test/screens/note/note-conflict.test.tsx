import "fake-indexeddb/auto";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { getConflict, recordConflict } from "@/lib/sync/conflict.ts";
import { NoteConflict } from "@/screens/note/note-conflict.tsx";
import { fixture, unlockTestVault } from "../../helpers.ts";

const FITNESS = fixture()[0]!;
const MAC = { ...FITNESS, body: "Mac text" };

beforeAll(unlockTestVault);
afterEach(cleanup);
beforeEach(async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(() => Promise.reject(new TypeError("offline"))),
  );
  await clearStore();
  await putNotes([FITNESS]);
  await recordConflict({ path: FITNESS.path, mine: "My careful words", current: MAC });
});

async function open() {
  const conflict = (await getConflict(FITNESS.path))!;
  render(<NoteConflict note={FITNESS} conflict={conflict} />);
  return userEvent.setup({ delay: null });
}

describe("note conflict", () => {
  it("Keep the home server version asks first, and Cancel keeps the owner's text", async () => {
    const user = await open();
    await user.click(screen.getByRole("button", { name: "Keep the home server version" }));
    expect(await screen.findByText(/This deletes your version/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect((await getConflict(FITNESS.path))?.mine).toBe("My careful words");
  });

  it("closing the sheet keeps the owner's text too", async () => {
    const user = await open();
    await user.click(screen.getByRole("button", { name: "Keep the home server version" }));
    await screen.findByText(/This deletes your version/);
    await user.keyboard("{Escape}");
    expect((await getConflict(FITNESS.path))?.mine).toBe("My careful words");
  });

  it("confirming drops the owner's version", async () => {
    const user = await open();
    await user.click(screen.getByRole("button", { name: "Keep the home server version" }));
    await user.click(await screen.findByRole("button", { name: "Delete your version" }));
    await vi.waitFor(async () => expect(await getConflict(FITNESS.path)).toBeUndefined());
  });

  it("Keep your version needs no confirm", async () => {
    const user = await open();
    await user.click(screen.getByRole("button", { name: "Keep your version" }));
    await vi.waitFor(async () => expect(await getConflict(FITNESS.path)).toBeUndefined());
    expect(screen.queryByText(/This deletes your version/)).toBeNull();
  });
});
