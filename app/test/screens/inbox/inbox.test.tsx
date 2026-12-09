import "fake-indexeddb/auto";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { InboxScreen } from "@/screens/inbox/inbox.tsx";
import { InboxBanner } from "@/shell/inbox-banner/inbox-banner.tsx";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { resetGroups } from "@/lib/sync/groups.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { niceDate } from "@/lib/notes/model.ts";
import { copy } from "@/content/index.ts";
import { unlockTestVault } from "../../helpers.ts";
import { capture } from "../../found-helpers.ts";

const WAX_PATH = "inbox/2026-12-04-wax-the-chain.md";
const WAX = "Wax the chain";
const BIKE_PATH = "inbox/2026-12-03-call-the-bike-shop.md";
const BIKE = "Call the bike shop";
const COTTAGE_PATH = "inbox/2026-11-05-ask-chantal.md";
const COTTAGE = "Ask Chantal about the cottage";

const wax = capture(WAX_PATH, WAX, "2026-12-04");
const bike = capture(BIKE_PATH, BIKE, "2026-12-03");
const cottage = capture(COTTAGE_PATH, COTTAGE, "2026-11-05");

beforeAll(async () => {
  await unlockTestVault();
  registerWrites();
});

beforeEach(async () => {
  resetSyncState();
  resetGroups();
  await clearStore();
});

afterEach(() => {
  vi.useRealTimers();
  cleanup();
  document.body.replaceChildren();
  vi.stubGlobal("fetch", () => Promise.reject(new TypeError("offline")));
});

describe("an empty Inbox", () => {
  it("draws no rows and no empty words", async () => {
    render(<InboxScreen />);

    await waitFor(() =>
      expect(screen.getByRole("heading", { name: copy.nav.inbox })).toBeVisible(),
    );
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
    expect(screen.queryByText(/empty/i)).toBeNull();
  });

  it("hides the Inbox banner on To-dos", async () => {
    render(<InboxBanner />);

    await waitFor(() => expect(screen.queryByText(copy.nav.sort)).toBeNull());
    expect(screen.queryByText(/to sort/i)).toBeNull();
  });
});

describe("inbox day groups", () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 4, 12));
    await putNotes([wax, bike, cottage]);
  });

  it("rows sit under day headers, newest day first", async () => {
    render(<InboxScreen />);

    await screen.findByText(WAX);

    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "Today",
      "Yesterday",
      niceDate("2026-11-05"),
    ]);

    expect(
      within(screen.getByText(WAX).closest("li")!).queryByText(/Today|Yesterday|2026-12-04/),
    ).toBeNull();
  });
});
