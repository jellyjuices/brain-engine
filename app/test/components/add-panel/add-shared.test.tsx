import "fake-indexeddb/auto";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { fixture, unlockTestVault } from "../../helpers.ts";
import { typeInto } from "../../live-box.ts";

const queued = { id: "c0ffee04", kind: "inbox", payload: {}, created_at: "2026-11-19T10:00:00" };
const queueJournal = vi.fn(async (..._args: unknown[]) => queued);
vi.mock("@/lib/platform/router.ts", () => ({ go: vi.fn() }));
vi.mock("@/flows/save-flow.ts", () => ({
  saveFlow: async (write: () => unknown) => {
    write();
    return true;
  },
}));
vi.mock("@/lib/sync/writes.ts", () => ({
  queueInbox: vi.fn(async () => queued),
  queueJournal: (...args: unknown[]) => queueJournal(...args),
}));

const { AddPanel } = await import("@/components/add-panel/add-panel.tsx");

beforeAll(unlockTestVault);
afterEach(cleanup);
beforeEach(async () => {
  queueJournal.mockClear();
  await clearStore();
  await putNotes(fixture());
});

async function openBox(kind: "To-do" | "Journal") {
  const user = userEvent.setup({ delay: null });
  render(<AddPanel />);
  await user.click(screen.getByRole("button", { name: "Add" }));
  await user.click(screen.getByRole("menuitem", { name: kind }));
  return { user, box: screen.getByRole("textbox", { name: kind }) };
}

describe("the Add boxes share the editor", () => {
  it.each(["To-do", "Journal"] as const)(
    "the %s box checks spelling and starts sentences with a capital",
    async (kind) => {
      const { box } = await openBox(kind);
      expect(box).toHaveAttribute("spellcheck", "true");
      expect(box).toHaveAttribute("autocapitalize", "sentences");
    },
  );

  it("the journal box keeps its tool order with Full screen last", async () => {
    await openBox("Journal");
    const bar = screen.getByRole("toolbar");
    expect(
      within(bar)
        .getAllByRole("button")
        .map((b) => b.getAttribute("aria-label")),
    ).toEqual(["Bold", "Italic", "List", "Tag", "Date", "Mention", "Full screen"]);
  });

  it("Cmd+Z in the journal box takes back the last word typed", async () => {
    const { user, box } = await openBox("Journal");
    typeInto(box, "Call mom ");
    typeInto(box, "Call mom and dad");
    await user.keyboard("{Meta>}z{/Meta}");
    expect(box).toHaveTextContent("Call mom");
    expect(box).not.toHaveTextContent("and dad");
  });

  it("Cmd+Enter in the journal box saves the entry", async () => {
    const { user, box } = await openBox("Journal");
    typeInto(box, "Slept well");
    await user.keyboard("{Meta>}{Enter}{/Meta}");
    expect(queueJournal.mock.calls[0]?.[0]).toMatchObject({ text: "Slept well" });
  });

  it("the to-do box still shows a picked date in the Details row above the box", async () => {
    const { user, box } = await openBox("To-do");
    typeInto(box, "Call mom");
    await user.click(screen.getByRole("button", { name: "Date" }));
    await user.click(screen.getByRole("button", { name: /Tomorrow/ }));
    expect(screen.getByRole("group", { name: "Details" }).nextElementSibling).toBe(box);
  });

  it("the journal box has no Details row for a picked date", async () => {
    const { user, box } = await openBox("Journal");
    typeInto(box, "Slept well");
    await user.click(screen.getByRole("button", { name: "Date" }));
    await user.click(screen.getByRole("button", { name: /Tomorrow/ }));
    expect(screen.queryByRole("group", { name: "Details" })).toBeNull();
  });

  it.each(["To-do", "Journal"] as const)(
    "a tool tap in the %s box keeps the keyboard up",
    async (kind) => {
      await openBox(kind);
      const stayed = fireEvent.pointerDown(screen.getByRole("button", { name: "Bold" }));
      expect(stayed).toBe(false);
    },
  );
});
