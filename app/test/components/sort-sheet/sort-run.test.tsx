import "fake-indexeddb/auto";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  SortRunBody,
  sortRunSheet,
  type SortRunActions,
} from "@/components/sort-sheet/sort-run.tsx";
import type { StoredNote } from "@/lib/notes/model.ts";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { copy } from "@/content/index.ts";
import { note, unlockTestVault } from "../../helpers.ts";
import { closeSheets } from "../../close-sheets.ts";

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

afterEach(async () => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  await closeSheets();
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
  it("asks for a date after a sort to the guess, then shows the next row", async () => {
    const { user } = await openRun();
    expect(screen.getByText(/Suggested sort · 1 of 3/)).toBeInTheDocument();

    await tap(user, copy.sort.sortTo("Cycling"));
    expect(actions.sortToGuess).not.toHaveBeenCalled();
    expect(screen.getByText(copy.sort.pickDate)).toBeInTheDocument();
    await tap(user, copy.common.tomorrow);

    expect(actions.sortToGuess).toHaveBeenCalledWith(
      rows[0],
      expect.objectContaining({ path: cycling.path }),
      expect.any(String),
    );
    expect(screen.getByText("Hang the shelf")).toBeInTheDocument();
    expect(screen.getByText(/Suggested sort · 2 of 3/)).toBeInTheDocument();
  });

  it("moves on after a skip or a delete, to a row with no guess", async () => {
    const { user } = await openRun();

    await tap(user, copy.sort.skip);
    expect(screen.getByText("Hang the shelf")).toBeInTheDocument();
    expect(actions.sortToGuess).not.toHaveBeenCalled();
    expect(actions.remove).not.toHaveBeenCalled();
    await tap(user, copy.common.delete);

    expect(actions.remove).toHaveBeenCalledWith(rows[1]);
    expect(screen.getByText("Polish the rim")).toBeInTheDocument();
    expect(screen.queryByText(/Suggested sort/)).toBeNull();
  });

  it("asks for a date after a subject pick, then shows the next row", async () => {
    const { user } = await openRun();

    await tap(user, copy.sort.somewhereElse);
    await tap(user, /Garage/);
    expect(actions.pick).not.toHaveBeenCalled();
    expect(screen.getByText(copy.sort.pickDate)).toBeInTheDocument();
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

  it("closes at once with no check when a row was skipped, and the skipped row stays", async () => {
    const { user, isClosed } = await openRun();
    await tap(user, copy.sort.skip);
    await tap(user, copy.sort.sortTo("Garage"));
    await tap(user, copy.common.tomorrow);
    await tap(user, copy.common.delete);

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

  it("shows the date step first for a row with only a mention, with a way back", async () => {
    const { user } = await openRun([cycling, garage], [mention, ...rows]);

    expect(await screen.findByText(copy.sort.pickDate)).toBeInTheDocument();
    expect(actions.sortToGuess).not.toHaveBeenCalled();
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

  it("on a page, sorts a row with a date and a mention only after a tap", async () => {
    const known = [cycling, garage];
    await putNotes(known);
    const onNext = vi.fn();
    render(
      <SortRunBody
        rows={[rows[2]!, dated]}
        notes={known}
        subjects={subjects}
        actions={actions}
        page={{ start: 1, onNext }}
      />,
    );
    const sort = await screen.findByRole("button", { name: copy.sort.sortTo("Garage") });
    expect(actions.sortToGuess).not.toHaveBeenCalled();
    await userEvent.setup({ delay: null }).click(sort);

    expect(actions.sortToGuess).toHaveBeenCalledWith(dated, garage, "2026-12-20");
    expect(onNext).toHaveBeenCalledOnce();
  });
});
