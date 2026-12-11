import "fake-indexeddb/auto";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { OutboxItem } from "@/lib/sync/outbox.ts";
import { selectEditable } from "@/lib/platform/editable.ts";
import { note, unlockTestVault } from "../../helpers.ts";

const queueInbox = vi.fn(async (..._args: unknown[]) => ({
  id: "c0ffee01",
  kind: "inbox",
  payload: {},
  created_at: "2026-11-19T10:00:00",
}));
const sent: { done: unknown }[] = [];
vi.mock("@/lib/platform/router.ts", () => ({ go: vi.fn() }));
vi.mock("@/flows/save-flow.ts", () => ({
  saveFlow: async (write: () => Promise<OutboxItem>, done: unknown) => {
    const item = await write();
    sent.push({ done: typeof done === "function" ? await done(item) : done });
    return true;
  },
}));
vi.mock("@/lib/sync/writes.ts", () => ({ queueInbox }));

const { AddPanel } = await import("@/components/add-panel/add-panel.tsx");
const { putNotes } = await import("@/lib/storage/store.ts");

beforeAll(unlockTestVault);
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-11-19T10:00:00"));
  queueInbox.mockClear();
  sent.length = 0;
  await putNotes([note("places/depot.md", "", { title: "Depot", type: "Place" })]);
});
afterEach(() => {
  vi.useRealTimers();
  cleanup();
});

async function typeTodo(text: string) {
  const user = userEvent.setup({ delay: null });
  render(<AddPanel />);
  await user.click(screen.getByRole("button", { name: "Add" }));
  await user.click(screen.getByRole("menuitem", { name: "To-do" }));
  const box = screen.getByRole("textbox", { name: "To-do" });
  box.focus();
  box.textContent = text;
  selectEditable(box, text.length, text.length);
  fireEvent.input(box);
  return user;
}

describe("AddPanel suggested home", () => {
  it("offers a subject the to-do names", async () => {
    await typeTodo("pay the depot fee fri");
    expect(await screen.findByRole("button", { name: "Sort to Depot" })).toBeInTheDocument();
  });

  it("shows the suggested homes in their own row right above three lines of to-do text", async () => {
    await typeTodo("pay the depot fee fri\nbring the gate code\nask about parking");
    const homes = await screen.findByRole("group", { name: "Where it goes" });
    const row = screen.getByRole("group", { name: "Details" });
    const box = screen.getByRole("textbox", { name: "To-do" });
    expect([row.contains(homes), row.nextElementSibling]).toEqual([true, box]);
  });

  it("a tap on a suggested home keeps the focus in the to-do text", async () => {
    const user = await typeTodo("pay the depot fee fri");
    await user.click(await screen.findByRole("button", { name: "Sort to Depot" }));
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "To-do" }));
  });

  it("sends the picked home with the to-do and the toast says it waits in Inbox", async () => {
    const user = await typeTodo("pay the depot fee fri");
    await user.click(await screen.findByRole("button", { name: "Sort to Depot" }));
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect([queueInbox.mock.calls[0], sent[0]?.done]).toMatchObject([
      ["pay the depot fee fri", "places/depot.md", [], undefined, undefined],
      { message: "Added to Inbox", detail: "Fri Nov 20" },
    ]);
  });
});
