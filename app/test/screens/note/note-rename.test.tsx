import "fake-indexeddb/auto";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts, toastSnapshot } from "@/components/toast/toast-store.ts";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { list, remove } from "@/lib/sync/outbox.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { NoteRead } from "@/screens/note/note-read.tsx";
import { copy } from "@/content/index.ts";
import { note, unlockTestVault } from "../../helpers.ts";
import { reply } from "../../shell/shell-setup.tsx";

const SHED = note("projects/garden-shed.md", "# Notes\n\nPaint the door.\n", {
  type: "Project",
  title: "Garden shed",
});
const JO = note("people/jo-sample.md", "# Notes\n\nMet at the park.\n", {
  type: "Person",
  title: "Jo",
  meta: { full_name: "Jo Sample" },
});

function answer(url: string, init?: RequestInit) {
  if (init?.method === "PUT") {
    const sent = JSON.parse(String(init.body)) as { title: string };
    return reply(200, { ...SHED, title: sent.title, hash: "sha-2" });
  }
  return reply(404, { error: "No" });
}

const server = vi.fn((url: string, init?: RequestInit) => Promise.resolve(answer(url, init)));

function puts() {
  return server.mock.calls
    .filter(([, init]) => init?.method === "PUT")
    .map(([url, init]) => [url, JSON.parse(String(init?.body)) as unknown]);
}

beforeAll(unlockTestVault);

beforeEach(async () => {
  resetSyncState();
  clearToasts();
  server.mockClear();
  vi.stubGlobal("fetch", server);
  await clearStore();
  await Promise.all((await list()).map((item) => remove(item.id)));
  registerWrites();
  await putNotes([SHED, JO]);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("rename a page in place", () => {
  it("a typed title with Enter sends the new name and keeps the file", async () => {
    const user = userEvent.setup({ delay: null });
    render(<NoteRead path={SHED.path} />);
    await user.click(await screen.findByRole("textbox", { name: copy.notes.editTitle }));
    await user.keyboard("{Control>}a{/Control}{Backspace}Tool shed{Enter}");
    await vi.waitFor(() =>
      expect([puts(), toastSnapshot().map((t) => t.message)]).toEqual([
        [
          [
            "/api/notes/projects/garden-shed.md",
            { body: SHED.body, base: SHED.hash, tags: SHED.tags, title: "Tool shed" },
          ],
        ],
        [copy.notes.renamed("Tool shed")],
      ]),
    );
  });

  it("a person with a full name shows the name as plain text", async () => {
    render(<NoteRead path={JO.path} />);
    await screen.findByRole("heading", { name: "Jo Sample" });
    expect(screen.queryByRole("textbox", { name: copy.notes.editTitle })).toBeNull();
  });
});
