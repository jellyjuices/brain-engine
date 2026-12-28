import "fake-indexeddb/auto";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { OutboxItem } from "@/lib/sync/outbox.ts";
import { selectEditable } from "@/lib/platform/editable.ts";
import { unlockTestVault } from "../../helpers.ts";

const queueInbox = vi.fn(async (..._args: unknown[]) => ({
  id: "c0ffee02",
  kind: "inbox",
  payload: {},
  created_at: "2026-11-19T10:00:00",
}));
vi.mock("@/lib/platform/router.ts", () => ({ go: vi.fn() }));
vi.mock("@/lib/flows/save/save-flow.ts", () => ({
  saveFlow: async (write: () => Promise<OutboxItem>) => {
    await write();
    return true;
  },
}));
vi.mock("@/lib/sync/writes.ts", () => ({ queueInbox }));

const { AddPanel } = await import("@/components/add-panel/add-panel.tsx");

beforeAll(unlockTestVault);
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-11-19T10:00:00"));
  queueInbox.mockClear();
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

async function pick(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(screen.getByRole("button", { name: "Priority" }));
  const list = screen.getByRole("list", { name: "Priority" });
  await user.click(within(list).getByRole("button", { name }));
}
function details() {
  return screen.getByRole("group", { name: "Details" });
}

describe("AddPanel priority", () => {
  it("shows a chip for High or Low, none for Normal, and the chip's x removes it", async () => {
    const user = await typeTodo("Call the roofer");
    await pick(user, "High");
    expect(within(details()).getByText("High")).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Priority" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Remove priority" }));
    expect(screen.queryByText("High")).toBeNull();
    await pick(user, "Low");
    expect(within(details()).getByText("Low")).toBeInTheDocument();
    await pick(user, "Normal");
    expect(screen.queryByRole("group", { name: "Details" })).toBeNull();
  });

  it.each([
    ["High", "high"],
    ["Low", "low"],
    ["Normal", undefined],
  ])("the add sends a pick of %s with the to-do", async (name, sent) => {
    const user = await typeTodo("Call the roofer");
    await pick(user, name);
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(queueInbox.mock.calls[0]).toEqual(["Call the roofer", undefined, [], sent, undefined]);
  });
});
