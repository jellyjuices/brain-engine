import "fake-indexeddb/auto";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { selectEditable } from "@/lib/platform/editable.ts";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { fixture, note, unlockTestVault } from "../../helpers.ts";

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

const { AddPanel } = await import("@/components/add-panel/add-panel.tsx");

beforeAll(unlockTestVault);
afterEach(cleanup);
beforeEach(async () => {
  queueInbox.mockClear();
  await clearStore();
  await putNotes([...fixture(), note("areas/money.md", "", { title: "Money", tags: ["money"] })]);
});

async function openTodo(text: string) {
  const user = userEvent.setup({ delay: null });
  render(<AddPanel />);
  await user.click(screen.getByRole("button", { name: "Add" }));
  await user.click(screen.getByRole("menuitem", { name: "To-do" }));
  const box = screen.getByRole("textbox", { name: "To-do" });
  box.focus();
  box.textContent = text;
  selectEditable(box, text.length, text.length);
  fireEvent.input(box);
  return { user, box };
}

describe("quick add tool bar", () => {
  it("keeps the panel open after a tool tap", async () => {
    const { user } = await openTodo("Call mom");
    await user.click(screen.getByRole("button", { name: "Bold" }));
    expect(screen.getByRole("textbox", { name: "To-do" })).toBeInTheDocument();
  });

  it("keeps the focus in the box after a tool tap", async () => {
    const { user, box } = await openTodo("Call mom");
    await user.click(screen.getByRole("button", { name: "Tag" }));
    expect(document.activeElement).toBe(box);
  });

  it("Mention opens note suggestions and a pick writes the name with its @", async () => {
    const { user, box } = await openTodo("Call");
    await user.click(screen.getByRole("button", { name: "Mention" }));
    await user.click(await screen.findByRole("button", { name: /Alex/ }));
    expect(box).toHaveTextContent("Call @Alex");
  });

  it("a picked name is drawn as a mention", async () => {
    const { user } = await openTodo("Call");
    await user.click(screen.getByRole("button", { name: "Mention" }));
    await user.click(await screen.findByRole("button", { name: /Alex/ }));
    expect(screen.getByText("@Alex").className).toMatch(/liveMention/);
  });

  it("Tag opens tag suggestions and a pick saves the tag with the to-do", async () => {
    const { user } = await openTodo("Pay rent");
    await user.click(screen.getByRole("button", { name: "Tag" }));
    await user.click(await screen.findByRole("button", { name: /^#money/ }));
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(queueInbox).toHaveBeenCalledWith("Pay rent", undefined, ["money"]);
  });

  it("Escape closes the suggestions and keeps the box open", async () => {
    const { user } = await openTodo("Call @Al");
    await screen.findByRole("button", { name: /Alex/ });
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("button", { name: /Alex/ })).toBeNull();
    expect(screen.getByRole("textbox", { name: "To-do" })).toBeInTheDocument();
  });

  it("pastes plain text at the caret as one line break per line", async () => {
    const { box } = await openTodo("Call  now");
    selectEditable(box, 5, 5);
    fireEvent.paste(box, { clipboardData: { getData: () => "mom\r\nand dad" } });
    expect(box.textContent).toBe("Call mom\nand dad now");
    expect(box.childNodes).toHaveLength(1);
  });

  it("typing @ opens note suggestions", async () => {
    await openTodo("Call @Al");
    expect(await screen.findByRole("button", { name: /Alex/ })).toBeInTheDocument();
  });
});

describe("tool bar pressed state", () => {
  it("all buttons rest unpressed", async () => {
    await openTodo("Call mom");
    expect(
      ["Bold", "Italic", "Tag", "Mention"].map((name) =>
        screen.getByRole("button", { name }).getAttribute("aria-pressed"),
      ),
    ).toEqual(["false", "false", "false", "false"]);
  });

  it.each(["Bold", "Italic"])("%s shows pressed after it is turned on", async (name) => {
    const { user } = await openTodo("Call mom");
    await user.click(screen.getByRole("button", { name }));
    expect(screen.getByRole("button", { name })).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name }));
    expect(screen.getByRole("button", { name })).toHaveAttribute("aria-pressed", "false");
  });

  it("Bold shows pressed when the caret moves into bold text", async () => {
    const { user, box } = await openTodo("Call mom now");
    selectEditable(box, 6, 6);
    await user.click(screen.getByRole("button", { name: "Bold" }));
    selectEditable(box, 0, 0);
    fireEvent.select(box);
    expect(screen.getByRole("button", { name: "Bold" })).toHaveAttribute("aria-pressed", "false");
    selectEditable(box, 6, 6);
    fireEvent.select(box);
    expect(screen.getByRole("button", { name: "Bold" })).toHaveAttribute("aria-pressed", "true");
  });

  it("Tag shows pressed while the tag picker is open", async () => {
    const { user } = await openTodo("Pay rent");
    await user.click(screen.getByRole("button", { name: "Tag" }));
    await screen.findByRole("button", { name: /^#money/ });
    expect(screen.getByRole("button", { name: "Tag" })).toHaveAttribute("aria-pressed", "true");
  });

  it("Mention shows pressed while the mention picker is open", async () => {
    const { user } = await openTodo("Call");
    await user.click(screen.getByRole("button", { name: "Mention" }));
    await screen.findByRole("button", { name: /Alex/ });
    expect(screen.getByRole("button", { name: "Mention" })).toHaveAttribute("aria-pressed", "true");
  });

  it("List shows pressed when the caret is on a list line in the journal", async () => {
    const user = userEvent.setup({ delay: null });
    render(<AddPanel />);
    await user.click(screen.getByRole("button", { name: "Add" }));
    await user.click(screen.getByRole("menuitem", { name: "Journal" }));
    const box = screen.getByRole("textbox", { name: "Journal" });
    box.focus();
    box.textContent = "plain\n- one";
    selectEditable(box, 9, 9);
    fireEvent.input(box);
    expect(screen.getByRole("button", { name: "List" })).toHaveAttribute("aria-pressed", "true");
    selectEditable(box, 2, 2);
    fireEvent.select(box);
    expect(screen.getByRole("button", { name: "List" })).toHaveAttribute("aria-pressed", "false");
  });
});
