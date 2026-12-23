import "fake-indexeddb/auto";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { note, unlockTestVault } from "../../helpers.ts";

const queueInbox = vi.fn(async (..._args: unknown[]) => ({ id: "c0ffee02" }));
vi.mock("@/lib/platform/router.ts", () => ({ go: vi.fn() }));
vi.mock("@/flows/save-flow.ts", () => ({
  saveFlow: async (write: () => Promise<unknown>) => {
    await write();
    return true;
  },
}));
vi.mock("@/lib/sync/writes.ts", () => ({ queueInbox }));

const { AddPanel } = await import("@/components/add-panel/add-panel.tsx");
const { openAddBox } = await import("./add-box.tsx");
const { clearStore, putNotes } = await import("@/lib/storage/store.ts");
const { readDraft } = await import("@/lib/storage/drafts.ts");

beforeAll(unlockTestVault);
beforeEach(async () => {
  queueInbox.mockClear();
  await clearStore();
  await putNotes([
    note("goals/run.md", "", { title: "Run 10 km", type: "Goal" }),
    note("places/run.md", "", { title: "Run 10 km", type: "Place" }),
  ]);
});
afterEach(cleanup);

const TEXT = "buy shoes to run 10 km ";
const offered = { name: "Link to the goal Run 10 km" };
const taken = { name: "Goal Run 10 km, picked" };

describe("AddPanel suggested goal", () => {
  it("sends the goal next to the place, each picked on its own", async () => {
    const { user } = await openAddBox("To-do", TEXT);
    await user.click(await screen.findByRole("button", offered));
    await user.click(screen.getByRole("button", { name: "Sort to Run 10 km" }));
    expect(screen.getByRole("button", taken)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(queueInbox.mock.calls[0]).toEqual([
      TEXT.trim(),
      "places/run.md",
      [],
      undefined,
      undefined,
      "goals/run.md",
    ]);
  });

  it("links nothing by itself, and a second tap takes the goal off", async () => {
    const { user } = await openAddBox("To-do", TEXT);
    await user.click(await screen.findByRole("button", offered));
    await user.click(screen.getByRole("button", taken));
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(queueInbox.mock.calls[0]).toHaveLength(5);
  });

  it("keeps the picked goal in the draft", async () => {
    const { user } = await openAddBox("To-do", TEXT);
    await user.click(await screen.findByRole("button", offered));
    await waitFor(async () =>
      expect(await readDraft("add-todo")).toMatchObject({ goal: "goals/run.md" }),
    );
  });

  it("shows the picked goal again when the draft comes back", async () => {
    const { user } = await openAddBox("To-do", TEXT);
    await user.click(await screen.findByRole("button", offered));
    await waitFor(async () => expect(await readDraft("add-todo")).toHaveProperty("goal"));
    cleanup();
    render(<AddPanel />);
    await user.click(screen.getByRole("button", { name: "Add" }));
    await user.click(screen.getByRole("menuitem", { name: "To-do" }));
    await waitFor(() => expect(screen.getByRole("button", taken)).toBeInTheDocument(), {
      timeout: 5000,
    });
  });

  it("shows no goal for a journal entry", async () => {
    await openAddBox("Journal", TEXT);
    expect(screen.queryByRole("button", offered)).not.toBeInTheDocument();
  });
});
