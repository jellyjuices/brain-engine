import "fake-indexeddb/auto";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { AddPanel } from "@/components/add-panel/add-panel.tsx";
import { requestAdd } from "@/components/add-panel/add-request.ts";
import { copy } from "@/content/index.ts";
import { useRoute } from "@/hooks/use-route.ts";
import { putNotes } from "@/lib/storage/store.ts";
import { SCREENS } from "@/shell/screens.ts";
import { note, unlockTestVault } from "../../helpers.ts";

const PATH = "people/sam-okafor.md";
const SAM = note(PATH, "# Notes\n", { type: "Person", title: "Sam Okafor" });

const saveFlow = vi.hoisted(() => vi.fn(async (_run: unknown, _message?: string) => true));
const state = vi.hoisted(() => ({ notes: [] as unknown[] }));

vi.mock("@/flows/save-flow.ts", () => ({ saveFlow }));
vi.mock("@/lib/sync/api.ts", () => ({
  api: vi.fn(async () => ({
    ok: true,
    status: 200,
    data: { lines: [], since: "", after: 0 },
  })),
}));
vi.mock("@/hooks/use-notes.ts", () => ({ useNotes: () => state.notes }));

function Host() {
  const { Component } = SCREENS[useRoute().name];
  return (
    <>
      <Component />
      <AddPanel />
    </>
  );
}

function open() {
  history.replaceState(null, "", `/timeline/${PATH}`);
  render(<Host />);
}

beforeAll(unlockTestVault);

beforeEach(async () => {
  saveFlow.mockClear();
  state.notes = [SAM];
  await putNotes([SAM]);
});

afterEach(cleanup);

describe("timeline add", () => {
  it("the plus opens the note box for the subject", async () => {
    const user = userEvent.setup({ delay: null });
    open();
    await user.click(await screen.findByRole("button", { name: copy.ask.addTo("Sam Okafor") }));
    const box = await screen.findByRole("textbox", { name: "Note" });
    expect(box).toHaveAttribute("data-placeholder", "Write a note for Sam Okafor");
  });

  it("save sends the words Added to Today and the subject", async () => {
    const user = userEvent.setup({ delay: null });
    open();
    await user.click(await screen.findByRole("button", { name: copy.ask.addTo("Sam Okafor") }));
    const box = await screen.findByRole("textbox", { name: "Note" });
    box.textContent = "Called Sam";
    fireEvent.input(box);
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(saveFlow).toHaveBeenCalled());
    expect(saveFlow.mock.calls[0]?.[1]).toBe("Added to Today and Sam Okafor");
  });

  it("a subject that is not in the store keeps the panel closed", async () => {
    open();
    requestAdd({ about: "people/nobody.md" });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(screen.queryByRole("textbox", { name: "Note" })).toBeNull();
  });
});
