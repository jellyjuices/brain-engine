import "fake-indexeddb/auto";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { selectEditable } from "@/lib/platform/editable.ts";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { fixture, note, unlockTestVault } from "../../helpers.ts";
import { copy } from "@/content/index.ts";
import { openAddBox } from "./add-box.tsx";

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

describe("quick add tool bar", () => {
  it("keeps the panel open and the focus in the box after a tool tap", async () => {
    const { user, box } = await openAddBox("To-do", "Call mom");
    await user.click(screen.getByRole("button", { name: "Tag" }));
    expect(screen.getByRole("textbox", { name: "To-do" })).toBeInTheDocument();
    expect(document.activeElement).toBe(box);
  });

  it("Mention opens note suggestions and a pick writes the name with its @, drawn as a mention", async () => {
    const { user, box } = await openAddBox("To-do", "Call");
    await user.click(screen.getByRole("button", { name: "Mention" }));
    await user.click(await screen.findByRole("button", { name: /Alex/ }));
    expect(box).toHaveTextContent("Call @Alex");
    expect(screen.getByText("@Alex").className).toMatch(/liveMention/);
  });

  it("Tag opens tag suggestions and a pick saves the tag with the to-do", async () => {
    const { user } = await openAddBox("To-do", "Pay rent");
    await user.click(screen.getByRole("button", { name: "Tag" }));
    await user.click(await screen.findByRole("button", { name: /^#money/ }));
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(queueInbox).toHaveBeenCalledWith("Pay rent", undefined, ["money"], undefined, undefined);
  });

  it("Escape closes the suggestions and keeps the box open", async () => {
    const { user } = await openAddBox("To-do", "Call @Al");
    await screen.findByRole("button", { name: /Alex/ });
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("button", { name: /Alex/ })).toBeNull();
    expect(screen.getByRole("textbox", { name: "To-do" })).toBeInTheDocument();
  });

  it("pastes plain text at the caret as one line break per line", async () => {
    const { box } = await openAddBox("To-do", "Call  now");
    selectEditable(box, 5, 5);
    fireEvent.paste(box, { clipboardData: { getData: () => "mom\r\nand dad" } });
    expect(box.textContent).toBe("Call mom\nand dad now");
    expect(box.childNodes).toHaveLength(1);
  });

  it("to-do ends with Mention then Priority, and Priority is not inside the end block", async () => {
    await openAddBox("To-do", "Buy milk");
    const format = screen.getByRole("toolbar", { name: "Format" });
    const buttons = within(format).getAllByRole("button");
    expect(buttons[buttons.length - 2]).toHaveAttribute("aria-label", "Mention");
    expect(buttons[buttons.length - 1]).toHaveAttribute("aria-label", "Priority");
    expect(format.querySelector(".end")).toBeNull();
  });

  it("journal ends with Voice then Expand", async () => {
    await openAddBox("Journal", "Today I");
    const format = screen.getByRole("toolbar", { name: "Format" });
    const buttons = within(format).getAllByRole("button");
    expect(buttons[buttons.length - 2]).toHaveAttribute("aria-label", copy.voice.speak);
    expect(buttons[buttons.length - 1]).toHaveAttribute("aria-label", copy.add.fullScreen);
  });
});

describe("tool bar pressed state", () => {
  it("all buttons rest unpressed", async () => {
    await openAddBox("To-do", "Call mom");
    expect(
      ["Bold", "Italic", "Tag", "Mention"].map((name) =>
        screen.getByRole("button", { name }).getAttribute("aria-pressed"),
      ),
    ).toEqual(["false", "false", "false", "false"]);
  });

  it.each(["Bold", "Italic"])("%s shows pressed after it is turned on", async (name) => {
    const { user } = await openAddBox("To-do", "Call mom");
    await user.click(screen.getByRole("button", { name }));
    expect(screen.getByRole("button", { name })).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name }));
    expect(screen.getByRole("button", { name })).toHaveAttribute("aria-pressed", "false");
  });

  it("Bold shows pressed when the caret moves into bold text", async () => {
    const { user, box } = await openAddBox("To-do", "Call mom now");
    selectEditable(box, 6, 6);
    await user.click(screen.getByRole("button", { name: "Bold" }));
    selectEditable(box, 0, 0);
    fireEvent.select(box);
    expect(screen.getByRole("button", { name: "Bold" })).toHaveAttribute("aria-pressed", "false");
    selectEditable(box, 6, 6);
    fireEvent.select(box);
    expect(screen.getByRole("button", { name: "Bold" })).toHaveAttribute("aria-pressed", "true");
  });

  it.each([
    ["Tag", "Pay rent", /^#money/],
    ["Mention", "Call", /Alex/],
  ])("%s shows pressed while its picker is open", async (name, text, suggestion) => {
    const { user } = await openAddBox("To-do", text);
    await user.click(screen.getByRole("button", { name }));
    await screen.findByRole("button", { name: suggestion });
    expect(screen.getByRole("button", { name })).toHaveAttribute("aria-pressed", "true");
  });

  it("List shows pressed when the caret is on a list line in the journal", async () => {
    const { box } = await openAddBox("Journal", "plain\n- one");
    expect(screen.getByRole("button", { name: "List" })).toHaveAttribute("aria-pressed", "true");
    selectEditable(box, 2, 2);
    fireEvent.select(box);
    expect(screen.getByRole("button", { name: "List" })).toHaveAttribute("aria-pressed", "false");
  });
});
