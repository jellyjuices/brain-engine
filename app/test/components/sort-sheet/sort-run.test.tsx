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

const dated = { path: "inbox/2026-11-25-0930-a.md", text: "2026-12-20: Hang @Garage shelf" };
const mention = { path: "inbox/2026-11-25-0931-b.md", text: "Hang @Garage shelf" };
const dateOnly = { path: "inbox/2026-11-25-0932-c.md", text: "2026-12-20: Hang a shelf" };

async function openRun(known: StoredNote[] = [cycling, garage], list = rows) {
  await putNotes(known);
  const user = userEvent.setup({ delay: null });
  let closed = false;
  await act(async () => {
    void sortRunSheet(list, known, subjects, actions).then(() => {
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

  it("shows the date step after a sort to the guess", async () => {
    const { user } = await openRun();

    await tap(user, copy.sort.sortTo("Cycling"));

    expect(actions.sortToGuess).not.toHaveBeenCalled();
    expect(screen.getByText(copy.sort.pickDate)).toBeInTheDocument();
  });

  it("moves to the next row after picking a date from the date step", async () => {
    const { user } = await openRun();

    await tap(user, copy.sort.sortTo("Cycling"));
    await tap(user, copy.common.tomorrow);

    expect(actions.sortToGuess).toHaveBeenCalledWith(
      rows[0],
      expect.objectContaining({ path: cycling.path }),
      expect.any(String),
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

    expect(screen.getByText("Polish the rim")).toBeInTheDocument();
    expect(screen.queryByText(/Suggested sort/)).toBeNull();
  });

  it("goes to the date step after a subject pick", async () => {
    const { user } = await openRun();

    await tap(user, copy.sort.somewhereElse);
    await tap(user, /Garage/);

    expect(actions.pick).not.toHaveBeenCalled();
    expect(screen.getByText(copy.sort.pickDate)).toBeInTheDocument();
  });

  it("moves to the next row after picking a date from the date step after a subject pick", async () => {
    const { user } = await openRun();

    await tap(user, copy.sort.somewhereElse);
    await tap(user, /Garage/);
    await tap(user, copy.common.tomorrow);

    expect(actions.pick).toHaveBeenCalledWith(rows[0], { note: garage }, expect.any(String));
    expect(screen.getByText("Hang the shelf")).toBeInTheDocument();
  });

  it("guesses a subject made by an earlier sort on a later row", async () => {
    actions.pick = vi.fn(() => void putNotes([garage]));
    const { user } = await openRun([cycling]);
    expect(screen.queryByText(copy.sort.sortTo("Garage"))).toBeNull();

    await tap(user, copy.sort.somewhereElse);
    await tap(user, /Garage/);
    await tap(user, copy.common.tomorrow);

    expect(await screen.findByText(copy.sort.sortTo("Garage"))).toBeInTheDocument();
  });

  it("closes at once after the last sort, with no check", async () => {
    const { user, isClosed } = await openRun();
    await tap(user, copy.sort.sortTo("Cycling"));
    await tap(user, copy.common.tomorrow);
    await tap(user, copy.sort.sortTo("Garage"));
    await tap(user, copy.common.tomorrow);
    await tap(user, copy.inbox.archive);

    expect(isClosed()).toBe(true);
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("closes at once with no check when a row was skipped, and the skipped row stays", async () => {
    const { user, isClosed } = await openRun();
    await tap(user, copy.sort.skip);
    await tap(user, copy.sort.sortTo("Garage"));
    await tap(user, copy.common.tomorrow);
    await tap(user, copy.inbox.archive);

    await waitFor(() => expect(isClosed()).toBe(true));
    expect(screen.queryByRole("status")).toBeNull();
    expect(actions.sortToGuess).toHaveBeenCalledTimes(1);
    expect(actions.remove).toHaveBeenCalledWith(rows[2]);
  });

  it("sorts a row with a date and a mention at once, then shows the next row", async () => {
    await openRun([cycling, garage], [dated, ...rows]);

    await waitFor(() =>
      expect(actions.sortToGuess).toHaveBeenCalledWith(dated, garage, "2026-12-20"),
    );
    expect(await screen.findByText("Wax the old frame")).toBeInTheDocument();
  });

  it("shows the date step first for a row with only a mention", async () => {
    await openRun([cycling, garage], [mention, ...rows]);

    expect(await screen.findByText(copy.sort.pickDate)).toBeInTheDocument();
    expect(actions.sortToGuess).not.toHaveBeenCalled();
  });

  it("goes back from that date step to the subject picker", async () => {
    const { user } = await openRun([cycling, garage], [mention, ...rows]);
    await tap(user, copy.common.back);

    expect(screen.getByText(copy.sort.pickSubject)).toBeInTheDocument();
  });

  it("skips the date step for a row with only a date, after the subject is chosen", async () => {
    const { user } = await openRun([cycling, garage], [dateOnly, ...rows]);
    await tap(user, copy.sort.pickSubject);
    await tap(user, /Garage/);

    expect(actions.pick).toHaveBeenCalledWith(dateOnly, { note: garage }, "2026-12-20");
    expect(screen.getByText("Wax the old frame")).toBeInTheDocument();
  });
});
