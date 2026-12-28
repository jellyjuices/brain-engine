import "fake-indexeddb/auto";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { AddPanel } from "@/components/add-panel/add-panel.tsx";
import { requestAdd } from "@/components/add-panel/add-request.ts";
import { editableSelection, editableText } from "@/lib/platform/editable.ts";
import { clearStore } from "@/lib/storage/store.ts";
import { DRAFT_MS, readDraft, storeDraft } from "@/lib/storage/drafts.ts";
import { list } from "@/lib/sync/outbox.ts";
import { unlockTestVault } from "../../helpers.ts";
import { typeInto } from "../../live-box.ts";
import { openAddBox } from "./add-box.tsx";

const queueInbox = vi.hoisted(() =>
  vi.fn(async (..._args: unknown[]) => ({
    id: "c0ffee05",
    kind: "inbox",
    payload: {},
    created_at: "2026-12-09T10:00:00",
  })),
);
vi.mock("@/lib/platform/router.ts", () => ({ go: vi.fn() }));
vi.mock("@/lib/flows/save/save-flow.ts", () => ({
  saveFlow: async (write: () => unknown) => {
    write();
    return true;
  },
}));
vi.mock("@/lib/sync/writes.ts", () => ({
  queueInbox: (...args: unknown[]) => queueInbox(...args),
}));

beforeAll(unlockTestVault);
beforeEach(clearStore);
afterEach(cleanup);

const KEPT_MS = { timeout: 3000 };

async function drafts() {
  return (await list()).filter((i) => i.kind.startsWith("draft-"));
}

async function queuedKinds() {
  return (await drafts()).map((i) => i.kind);
}

async function typeAndPause(box: HTMLElement, text: string) {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  typeInto(box, text);
  await act(() => vi.advanceTimersByTimeAsync(DRAFT_MS));
  vi.useRealTimers();
}

async function addAndPause(kind: "To-do" | "Journal", text: string) {
  const opened = await openAddBox(kind, "");
  await typeAndPause(opened.box, text);
  return opened;
}

async function openEmpty(kind: "To-do" | "Journal") {
  const user = userEvent.setup({ delay: null });
  render(<AddPanel />);
  await user.click(screen.getByRole("button", { name: "Add" }));
  await user.click(screen.getByRole("menuitem", { name: kind }));
  return screen.findByRole("textbox", { name: kind });
}

describe("a draft in an Add box", () => {
  it("is kept on the device and queued for save_draft after a pause in typing", async () => {
    await addAndPause("To-do", "Call mom");
    await vi.waitFor(
      async () => expect(await readDraft("add-todo")).toEqual({ text: "Call mom", tags: [] }),
      KEPT_MS,
    );
    await vi.waitFor(async () => expect(await queuedKinds()).toEqual(["draft-save"]), KEPT_MS);
    const [queued] = await drafts();
    expect(queued?.payload).toEqual({
      id: "add-todo",
      data: { text: "Call mom", tags: [] },
    });
  });

  it("comes back in the box after the app closes, with the caret after its last word", async () => {
    await storeDraft("add-journal", { text: "Slept badly", tags: [] });
    await openEmpty("Journal");
    const end = "Slept badly".length;
    await vi.waitFor(() => {
      const box = screen.getByRole("textbox", { name: "Journal" });
      expect([editableText(box), editableSelection(box)]).toEqual([
        "Slept badly",
        { start: end, end },
      ]);
      expect(box).toHaveFocus();
    }, KEPT_MS);
  });

  it("is dropped, locally and on the server, once the add saves", async () => {
    const { user } = await addAndPause("To-do", "Call mom");
    await vi.waitFor(async () => expect(await readDraft("add-todo")).not.toBeNull(), KEPT_MS);
    await user.click(screen.getByRole("button", { name: "Save" }));
    await vi.waitFor(async () => expect(await readDraft("add-todo")).toBeNull(), KEPT_MS);
    await vi.waitFor(async () => expect(await queuedKinds()).toEqual(["draft-drop"]), KEPT_MS);
  });

  it("is cleared when the box is emptied", async () => {
    const { box } = await addAndPause("To-do", "Call mom");
    await vi.waitFor(async () => expect(await readDraft("add-todo")).not.toBeNull(), KEPT_MS);
    await typeAndPause(box, "");
    await vi.waitFor(async () => expect(await readDraft("add-todo")).toBeNull(), KEPT_MS);
    await vi.waitFor(async () => expect(await queuedKinds()).toEqual(["draft-drop"]), KEPT_MS);
  });

  it("gives way to a text the panel was opened with, and leaves the kept draft alone", async () => {
    await storeDraft("add-todo", { text: "Old draft", tags: [] });
    render(<AddPanel />);
    act(() => requestAdd({ text: "Reply to Sam" }));
    const box = await screen.findByRole("textbox", { name: "To-do" });
    await new Promise((r) => setTimeout(r, 50));
    expect(editableText(box)).toBe("Reply to Sam");
    typeInto(box, "Reply to Sam today");
    await vi.waitFor(async () => expect(await readDraft("add-todo-ask")).not.toBeNull(), KEPT_MS);
    expect(await readDraft("add-todo")).toEqual({ text: "Old draft", tags: [] });
  });

  it("does not queue anything for a box that was only opened", async () => {
    await openEmpty("To-do");
    await new Promise((r) => setTimeout(r, 50));
    expect(await drafts()).toEqual([]);
  });
});
