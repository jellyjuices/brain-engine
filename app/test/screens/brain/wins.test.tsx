import "fake-indexeddb/auto";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts } from "@/components/toast/toast-store.ts";
import { Toasts } from "@/components/toast/toasts.tsx";
import { copy } from "@/content/index.ts";
import { todayIso } from "@/lib/notes/model.ts";
import { startRouter, stopRouter } from "@/lib/platform/router.ts";
import { clearStore, getNote, putNotes } from "@/lib/storage/store.ts";
import { list } from "@/lib/sync/outbox.ts";
import { resetSyncState, syncNow } from "@/lib/sync/sync.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { BrainScreen } from "@/screens/brain/brain.tsx";
import { note, unlockTestVault } from "../../helpers.ts";
import { reply } from "../../shell/shell-setup.tsx";

const NOTES = [
  note("areas/general.md", "# Wins\n\n- 2026-11-01 · Slept well\n- 2026-11-03 · Cooked dinner\n", {
    type: "Area",
  }),
  note("goals/run-far.md", "# Wins\n\n- 2026-11-03 · Ran 5 km\n- 2026-10-20 · Bought shoes\n", {
    type: "Goal",
  }),
];

const home = { isUp: false };
const posted: string[] = [];

async function answer(url: string, init?: RequestInit) {
  if (!home.isUp) throw new TypeError("offline");
  if (init?.method === "POST") {
    posted.push(`${url} ${String(init.body)}`);
    return reply(200, { created: true, undo_id: "u1" });
  }
  return reply(500, { error: "No pull in this test" });
}

function open(path: string) {
  history.replaceState(null, "", path);
  startRouter();
  render(
    <>
      <BrainScreen />
      <Toasts />
    </>,
  );
  return userEvent.setup({ delay: null, pointerEventsCheck: 0 });
}

function titles() {
  return screen.getAllByRole("listitem").map((row) => row.textContent);
}

beforeAll(async () => {
  registerWrites();
  await unlockTestVault();
});

beforeEach(async () => {
  resetSyncState();
  clearToasts();
  posted.length = 0;
  home.isUp = false;
  vi.stubGlobal("fetch", vi.fn(answer));
  await clearStore();
});

afterEach(() => {
  cleanup();
  stopRouter();
  vi.unstubAllGlobals();
});

describe("Wins", () => {
  it("lists the wins of General and of a goal together, newest first", async () => {
    await putNotes(NOTES);
    open("/brain/wins");
    await screen.findByText("Ran 5 km");

    expect(titles()).toEqual([
      expect.stringContaining("Cooked dinner"),
      expect.stringContaining("Ran 5 km"),
      expect.stringContaining("Slept well"),
      expect.stringContaining("Bought shoes"),
    ]);
  });

  it("counts them on the Brain tab", async () => {
    await putNotes(NOTES);
    open("/brain");

    expect(await screen.findByText(copy.notes.wins.count(4))).toBeInTheDocument();
  });

  it("shows an offline add at once, then sends it and keeps it in the copy", async () => {
    await putNotes(NOTES);
    const user = open("/brain/wins");
    await user.click(await screen.findByRole("button", { name: copy.notes.wins.add }));
    await user.type(await screen.findByLabelText(copy.notes.wins.sheet.label), "Called Sam");
    await user.click(screen.getByRole("button", { name: copy.notes.wins.sheet.button }));

    expect(await screen.findByText("Called Sam")).toBeInTheDocument();
    expect(await list()).toMatchObject([
      { kind: "win", payload: { text: "Called Sam", date: todayIso() } },
    ]);

    home.isUp = true;
    await syncNow();

    expect(await list()).toEqual([]);
    expect(posted).toEqual([expect.stringContaining('/api/wins {"text":"Called Sam"')]);
    expect((await getNote("areas/general.md"))?.body).toContain(`- ${todayIso()} · Called Sam`);
    await waitFor(() => expect(screen.getAllByText("Called Sam")).toHaveLength(1));
  });

  it("offers Undo for a sent win, which takes the line out of the copy too", async () => {
    await putNotes(NOTES);
    home.isUp = true;
    const user = open("/brain/wins");
    await user.click(await screen.findByRole("button", { name: copy.notes.wins.add }));
    await user.type(await screen.findByLabelText(copy.notes.wins.sheet.label), "Called Sam");
    await user.click(screen.getByRole("button", { name: copy.notes.wins.sheet.button }));
    await screen.findByText(copy.notes.wins.added);

    await user.click(screen.getByRole("button", { name: /^Undo/u }));

    await waitFor(() => expect(screen.queryByText("Called Sam")).toBeNull());
    expect((await getNote("areas/general.md"))?.body).not.toContain("Called Sam");
    expect((await getNote("areas/general.md"))?.body).toContain("Cooked dinner");
    await waitFor(() => expect(posted).toContain('/api/undo {"id":"u1"}'));
  });

  it("says there are no wins, and an add of spaces sends nothing", async () => {
    await putNotes([note("areas/general.md", "", { type: "Area" })]);
    const user = open("/brain/wins");
    await screen.findByText(copy.notes.wins.none);

    await user.click(screen.getByRole("button", { name: copy.notes.wins.add }));
    await user.type(await screen.findByLabelText(copy.notes.wins.sheet.label), "   ");

    expect(screen.getByRole("button", { name: copy.notes.wins.sheet.button })).toBeDisabled();
    expect(await list()).toEqual([]);
  });
});
