import "fake-indexeddb/auto";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { selectEditable } from "@/lib/platform/editable.ts";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { fixture, note, unlockTestVault } from "../../helpers.ts";
import { openAddBox } from "../../components/add-panel/add-box.tsx";

const queueInbox = vi.fn(async (..._args: unknown[]) => ({
  id: "c0ffee03",
  kind: "inbox",
  payload: {},
  created_at: "2026-11-19T10:00:00",
}));
vi.mock("@/lib/platform/router.ts", () => ({ go: vi.fn() }));
vi.mock("@/flows/save-flow.ts", () => ({
  saveFlow: async (write: () => unknown) => {
    write();
    return true;
  },
}));
vi.mock("@/lib/sync/writes.ts", () => ({
  queueInbox: (...args: unknown[]) => queueInbox(...args),
}));

beforeAll(unlockTestVault);
afterEach(cleanup);
beforeEach(async () => {
  queueInbox.mockClear();
  await clearStore();
  await putNotes([...fixture(), note("areas/money.md", "", { title: "Money", tags: ["money"] })]);
});

describe("add new tag", () => {
  it("creates a new tag from the suggestion and saves it with the to-do", async () => {
    const user = (await import("@testing-library/user-event")).default;
    const { box } = await openAddBox("To-do", "Buy");
    await user.click(screen.getByRole("button", { name: "Tag" }));
    selectEditable(box, 4, 4);
    fireEvent.input(box);
    box.focus();
    box.textContent = "Buy #Beans";
    selectEditable(box, 9, 9);
    fireEvent.input(box);
    const suggestion = await screen.findByRole("button", { name: /^#beans$/ });
    await user.click(suggestion);
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(queueInbox).toHaveBeenCalledWith(
      "Buy #Beans",
      undefined,
      ["beans"],
      undefined,
      undefined,
    );
  });
});
