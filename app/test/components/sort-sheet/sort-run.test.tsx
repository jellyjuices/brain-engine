import "fake-indexeddb/auto";
import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { sortRunSheet, type SortRunActions } from "@/components/sort-sheet/sort-run.tsx";
import type { StoredNote } from "@/lib/notes/model.ts";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { copy } from "@/content/index.ts";
import { note, unlockTestVault } from "../../helpers.ts";

const garage = note("topics/garage.md", "", { title: "Garage", type: "Topic" });
const cycling = note("topics/cycling.md", "", { title: "Cycling", type: "Topic" });

const rows = [
  { path: "inbox/2026-11-25-0910-wax.md", text: "Wax the old frame", serverInto: cycling.path },
  { path: "inbox/2026-11-25-0915-shelf.md", text: "Hang the shelf", serverInto: garage.path },
  { path: "inbox/2026-11-25-0920-rim.md", text: "Polish the rim" },
];

const subjects = [
  {
    key: garage.path,
    value: garage,
    match: "Garage",
    row: { title: "Garage", sub: "Topic" },
  },
];

let actions: SortRunActions;

beforeAll(unlockTestVault);

beforeEach(async () => {
  await clearStore();
  actions = { sortToGuess: vi.fn(), pick: vi.fn(), remove: vi.fn(), details: vi.fn() };
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

async function openRun(known: StoredNote[] = [cycling, garage]) {
  await putNotes(known);
  const user = userEvent.setup({ delay: null });
  let closed = false;
  await act(async () => {
    void sortRunSheet(rows, known, subjects, actions).then(() => {
      closed = true;
    });
  });
  return { user, isClosed: () => closed };
}

async function tap(user: ReturnType<typeof userEvent.setup>, name: string | RegExp) {
  await user.click(screen.getByRole("button", { name }));
}

describe("sort run sheet", () => {
  it("shows the first row with its guess and 1 of 3", async () => {
    await openRun();

    expect(screen.getByText("Wax the old frame")).toBeInTheDocument();
    expect(screen.getByText(/Suggested sort · 1 of 3/)).toBeInTheDocument();
  });

  it("moves to the next row after a sort to the guess", async () => {
    const { user } = await openRun();

    await tap(user, copy.sort.sortTo("Cycling"));

    expect(actions.sortToGuess).toHaveBeenCalledWith(
      rows[0],
      expect.objectContaining({ path: cycling.path }),
    );
    expect(screen.getByText("Hang the shelf")).toBeInTheDocument();
    expect(screen.getByText(/Suggested sort · 2 of 3/)).toBeInTheDocument();
  });

  it("moves to the next row after a skip and sends nothing", async () => {
    const { user } = await openRun();

    await tap(user, copy.sort.skip);

    expect(screen.getByText("Hang the shelf")).toBeInTheDocument();
    expect(actions.sortToGuess).not.toHaveBeenCalled();
    expect(actions.remove).not.toHaveBeenCalled();
  });

  it("moves to the next row after a delete", async () => {
    const { user } = await openRun();

    await tap(user, copy.inbox.archive);

    expect(actions.remove).toHaveBeenCalledWith(rows[0]);
    expect(screen.getByText("Hang the shelf")).toBeInTheDocument();
  });

  it("shows only the count when a row has no guess", async () => {
    const { user } = await openRun();
    await tap(user, copy.sort.skip);
    await tap(user, copy.sort.skip);

    expect(screen.getByText("3 of 3")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: copy.sort.pickSubject })).toBeInTheDocument();
  });

  it("picks a subject inside the same sheet, then goes on to the next row", async () => {
    const { user } = await openRun();

    await tap(user, copy.sort.somewhereElse);
    await tap(user, /Garage/);

    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    expect(actions.pick).toHaveBeenCalledWith(rows[0], { note: garage });
    expect(screen.getByText("Hang the shelf")).toBeInTheDocument();
  });

  it("guesses a subject made by an earlier sort on a later row", async () => {
    actions.pick = vi.fn(() => void putNotes([garage]));
    const { user } = await openRun([cycling]);
    expect(screen.queryByText(copy.sort.sortTo("Garage"))).toBeNull();

    await tap(user, copy.sort.somewhereElse);
    await tap(user, /Garage/);

    expect(await screen.findByText(copy.sort.sortTo("Garage"))).toBeInTheDocument();
  });

  it("shows a check after the last sort, then closes at 0.9 seconds", async () => {
    const { user, isClosed } = await openRun();
    await tap(user, copy.sort.sortTo("Cycling"));
    await tap(user, copy.sort.sortTo("Garage"));
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    vi.stubGlobal("jest", { advanceTimersByTime: vi.advanceTimersByTime });
    await tap(user, copy.inbox.archive);

    expect(screen.getByRole("status", { name: copy.sort.allSorted })).toBeInTheDocument();
    await vi.advanceTimersByTimeAsync(899);
    expect(isClosed()).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(isClosed()).toBe(true);
  });

  it("closes at once with no check when a row was skipped, and the skipped row stays", async () => {
    const { user, isClosed } = await openRun();
    await tap(user, copy.sort.skip);
    await tap(user, copy.sort.sortTo("Garage"));
    await tap(user, copy.inbox.archive);

    await waitFor(() => expect(isClosed()).toBe(true));
    expect(screen.queryByRole("status")).toBeNull();
    expect(actions.sortToGuess).toHaveBeenCalledTimes(1);
    expect(actions.remove).toHaveBeenCalledWith(rows[2]);
  });
});
