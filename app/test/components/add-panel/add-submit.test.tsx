import "fake-indexeddb/auto";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { AddPanel } from "@/components/add-panel/add-panel.tsx";
import { requestAdd } from "@/components/add-panel/add-request.ts";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { fixture, unlockTestVault } from "../../helpers.ts";
import { typeInto } from "../../live-box.ts";
import { openAddBox } from "./add-box.tsx";

const queued = {
  id: "c0ffee04",
  kind: "inbox",
  payload: {},
  created_at: "2026-11-21T10:00:00",
};
const queueInbox = vi.fn(async (..._args: unknown[]) => queued);
const queueJournal = vi.fn(async (..._args: unknown[]) => queued);
const queueNoteEntry = vi.fn(async (..._args: unknown[]) => queued);
const pickNote = vi.hoisted(() => vi.fn());
vi.mock("@/components/picker-sheet/picker-sheet.tsx", async (original) => ({
  ...(await original<object>()),
  pickNote,
}));
vi.mock("@/lib/platform/router.ts", () => ({ go: vi.fn() }));
vi.mock("@/lib/flows/save/save-flow.ts", () => ({
  saveFlow: async (write: () => unknown) => {
    write();
    return true;
  },
}));
vi.mock("@/lib/sync/writes.ts", () => ({
  queueInbox: (...args: unknown[]) => queueInbox(...args),
  queueJournal: (...args: unknown[]) => queueJournal(...args),
  queueNoteEntry: (...args: unknown[]) => queueNoteEntry(...args),
}));

beforeAll(unlockTestVault);
afterEach(cleanup);
beforeEach(async () => {
  queueInbox.mockClear();
  queueJournal.mockClear();
  await clearStore();
  await putNotes(fixture());
});

describe("command and enter in the add panel", () => {
  it.each([
    ["Cmd+Enter", { metaKey: true }],
    ["Ctrl+Enter", { ctrlKey: true }],
  ])("saves the to-do on %s", async (_name, modifier) => {
    const { box } = await openAddBox("To-do", "Call mom");
    fireEvent.keyDown(box, { key: "Enter", ...modifier });
    await vi.waitFor(() => expect(queueInbox.mock.calls[0]?.[0]).toBe("Call mom"));
  });

  it("leaves Shift+Enter to the editor as a line break, and does not save", async () => {
    const { box } = await openAddBox("To-do", "Call mom");
    expect(fireEvent.keyDown(box, { key: "Enter", shiftKey: true })).toBe(true);
    expect(queueInbox).not.toHaveBeenCalled();
  });

  it("does not save on Enter alone", async () => {
    const { box } = await openAddBox("To-do", "Call mom");
    fireEvent.keyDown(box, { key: "Enter" });
    expect(queueInbox).not.toHaveBeenCalled();
  });
});

describe("a to-do with from", () => {
  it("sends from to the outbox when saved", async () => {
    render(<AddPanel />);
    act(() => requestAdd({ from: "resources/shed-plan.md" }));
    const box = await screen.findByRole("textbox", { name: "To-do" });
    typeInto(box, "Ask Sam for the trailer");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(queueInbox).toHaveBeenCalledWith(
        "Ask Sam for the trailer",
        undefined,
        [],
        undefined,
        "resources/shed-plan.md",
      ),
    );
  });
});

describe("saving a journal entry", () => {
  it("saves on Cmd+Enter", async () => {
    const { box } = await openAddBox("Journal", "Slept well");
    fireEvent.keyDown(box, { key: "Enter", metaKey: true });
    await vi.waitFor(() =>
      expect(queueJournal.mock.calls[0]?.[0]).toMatchObject({ text: "Slept well" }),
    );
  });
});

describe("adding from a subject page", () => {
  const ALEX = "people/alex.md";

  async function addTo(kind: "To-do" | "Journal", text: string) {
    const user = userEvent.setup({ delay: null });
    render(<AddPanel layout="page" />);
    act(() => requestAdd({ about: ALEX, into: ALEX, kinds: true }));
    await user.click(await screen.findByRole("menuitem", { name: kind }));
    typeInto(await screen.findByRole("textbox", { name: kind }), text);
    await user.click(screen.getByRole("button", { name: "Save" }));
  }

  it("a to-do goes to the subject", async () => {
    await addTo("To-do", "Call the vet");
    await vi.waitFor(() =>
      expect(queueInbox.mock.calls[0]?.slice(0, 2)).toEqual(["Call the vet", ALEX]),
    );
  });

  it("a journal entry is about the subject", async () => {
    await addTo("Journal", "We went for a walk");
    await vi.waitFor(() =>
      expect(queueJournal.mock.calls[0]?.[0]).toMatchObject({
        text: "We went for a walk",
        about: ALEX,
      }),
    );
  });
});

describe("saving a note", () => {
  it("queues the text about the subject, to be filed at once", async () => {
    const alex = fixture().find((n) => n.type === "Person")!;
    pickNote.mockResolvedValueOnce(alex);
    const { user } = await openAddBox("Note", "Likes tea, not coffee.");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await vi.waitFor(() =>
      expect(queueNoteEntry.mock.calls[0]?.[0]).toMatchObject({
        text: "Likes tea, not coffee.",
        path: alex.path,
        date: expect.any(String),
      }),
    );
  });
});
