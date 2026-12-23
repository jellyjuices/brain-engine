import "fake-indexeddb/auto";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { AddPanel } from "@/components/add-panel/add-panel.tsx";
import { requestAdd } from "@/components/add-panel/add-request.ts";
import { putNotes } from "@/lib/storage/store.ts";
import { note, unlockTestVault } from "../../helpers.ts";

const saveFlow = vi.hoisted(() => vi.fn(async () => true));
vi.mock("@/lib/platform/router.ts", () => ({ go: vi.fn() }));
vi.mock("@/flows/save-flow.ts", () => ({ saveFlow }));

const PATH = "people/alex-sample.md";
const ALEX = note(PATH, "# Notes\n", { type: "Person", title: "Alex Sample" });

async function openEdit(save: (text: string) => Promise<boolean>) {
  render(<AddPanel />);
  act(() => requestAdd({ about: PATH, text: "Met at the trail", save }));
  const box = await screen.findByRole("textbox", { name: "Note" });
  await waitFor(() => expect(box.textContent).toBe("Met at the trail"));
  return box;
}

function edit(box: HTMLElement) {
  box.textContent = "Met at the lake";
  fireEvent.input(box);
}

beforeAll(unlockTestVault);

beforeEach(async () => {
  saveFlow.mockClear();
  await putNotes([ALEX]);
});

afterEach(cleanup);

describe("add request with its own save", () => {
  it("fills the box and calls save once with the edited text, not saveFlow", async () => {
    const save = vi.fn(async () => true);
    const user = userEvent.setup({ delay: null });
    const box = await openEdit(save);
    edit(box);
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save).toHaveBeenCalledWith("Met at the lake");
    expect(saveFlow).not.toHaveBeenCalled();
  });

  it("keeps the panel open and the text when save returns false", async () => {
    const save = vi.fn(async () => false);
    const user = userEvent.setup({ delay: null });
    const box = await openEdit(save);
    edit(box);
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(save).toHaveBeenCalled());
    expect(screen.getByRole("textbox", { name: "Note" }).textContent).toBe("Met at the lake");
  });

  it("without save, Save goes through saveFlow", async () => {
    const user = userEvent.setup({ delay: null });
    render(<AddPanel />);
    act(() => requestAdd({ about: PATH }));
    const box = await screen.findByRole("textbox", { name: "Note" });
    edit(box);
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(saveFlow).toHaveBeenCalledTimes(1));
  });
});
