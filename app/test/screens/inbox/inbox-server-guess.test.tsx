import "fake-indexeddb/auto";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts } from "@/components/toast/toast-store.ts";
import { InboxScreen } from "@/screens/inbox/inbox.tsx";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { resetGroups } from "@/lib/sync/groups.ts";
import { resetServerGuesses, serverGuesses } from "@/lib/sync/server-guesses.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { copy } from "@/content/index.ts";
import { unlockTestVault, note, tapWhenReady } from "../../helpers.ts";
import { capture } from "../../found-helpers.ts";
import { closeSheets } from "../../close-sheets.ts";
import { resizeTo, SMALL } from "../../shell/split/wide-shell.tsx";

const WAX_PATH = "inbox/2026-11-25-0910-wax-the-old-frame.md";
const WAX = "Cycling: wax the old frame";
const POLISH_PATH = "inbox/2026-11-25-0915-polish-the-rim.md";
const POLISH = "Polish the rim";
const GARAGE = "topics/garage.md";
const CYCLING = "topics/cycling.md";

const cycling = note(CYCLING, "# Notes\n", { type: "Topic", title: "Cycling" });
const garage = note(GARAGE, "# Notes\n", { type: "Topic", title: "Garage" });
const wax = capture(WAX_PATH, WAX, "2026-11-25T09:10:00Z");
const polish = capture(POLISH_PATH, POLISH, "2026-11-25T09:15:00Z");

beforeAll(async () => {
  await unlockTestVault();
  registerWrites();
});

beforeEach(async () => {
  resetSyncState();
  resetGroups();
  resetServerGuesses();
  clearToasts();
  resizeTo(SMALL);
  await clearStore();
  await putNotes([cycling, garage, wax]);
});

afterEach(async () => {
  await userEvent.keyboard("{Escape}");
  cleanup();
  await closeSheets();
  resizeTo(64);
  vi.stubGlobal("fetch", () => Promise.reject(new TypeError("offline")));
});

type Says = Record<string, string>;

function serverSays(first: Says, afterWrite: Says = first) {
  let current = first;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      if (url === "/api/unsorted") {
        const items = Object.entries(current).map(([path, into]) => ({
          kind: "capture",
          path,
          text: path,
          guess: { into, how: "learned", sure: true },
        }));
        return Response.json({ count: items.length, items });
      }
      if (init?.method === "POST") {
        current = afterWrite;
        return Response.json({ into: GARAGE, filed: [GARAGE], deleted: true });
      }
      throw new TypeError("offline");
    }),
  );
}

async function openRow(text: string) {
  const user = userEvent.setup({ delay: null });
  await user.click(await screen.findByText(text));
  return user;
}

describe("Inbox guess from the server", () => {
  it("shows the subject the server learned first in the sort sheet", async () => {
    serverSays({ [WAX_PATH]: GARAGE });
    render(<InboxScreen />);
    await waitFor(() => expect(serverGuesses().size).toBe(1));

    await openRow(WAX);

    expect(await screen.findByText(copy.sort.sortTo("Garage"))).toBeInTheDocument();
  });

  it("falls back to the device guess with no signal", async () => {
    render(<InboxScreen />);

    await openRow(WAX);

    expect(await screen.findByText(copy.sort.sortTo("Cycling"))).toBeInTheDocument();
  });

  it("marks the row with a guess when the server knows one and the device knows none", async () => {
    await putNotes([capture(WAX_PATH, "wax the old frame", "2026-11-25T09:10:00Z")]);
    serverSays({ [WAX_PATH]: GARAGE });

    render(<InboxScreen />);

    expect(await screen.findByRole("img", { name: copy.sort.hasGuess })).toBeInTheDocument();
  });

  it("falls back to the device guess when the server subject is not on this device", async () => {
    serverSays({ [WAX_PATH]: "topics/unknown-shed.md" });
    render(<InboxScreen />);
    await waitFor(() => expect(serverGuesses().size).toBe(1));

    await openRow(WAX);

    expect(await screen.findByText(copy.sort.sortTo("Cycling"))).toBeInTheDocument();
  });

  it("falls back to the device guess when the server subject was deleted", async () => {
    await putNotes([{ ...garage, status: "deprecated" }]);
    serverSays({ [WAX_PATH]: GARAGE });
    render(<InboxScreen />);
    await waitFor(() => expect(serverGuesses().size).toBe(1));

    await openRow(WAX);

    expect(await screen.findByText(copy.sort.sortTo("Cycling"))).toBeInTheDocument();
  });

  it("moves the same sheet to the next row with its own server guess after a sort", async () => {
    await putNotes([polish]);
    serverSays({ [WAX_PATH]: GARAGE, [POLISH_PATH]: CYCLING });
    render(<InboxScreen />);
    await waitFor(() => expect(serverGuesses().size).toBe(2));
    const user = await openRow(WAX);
    await tapWhenReady(user, copy.sort.sortTo("Garage"));
    await tapWhenReady(user, copy.common.tomorrow);

    expect(await screen.findByText(copy.sort.sortTo("Cycling"))).toBeInTheDocument();
    expect(screen.getByText(/2 of 2/)).toBeInTheDocument();
  });
});
