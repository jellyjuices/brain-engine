import "fake-indexeddb/auto";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { InboxScreen } from "@/screens/inbox/inbox.tsx";
import { InboxBanner } from "@/shell/inbox-banner/inbox-banner.tsx";
import { clearStore } from "@/lib/storage/store.ts";
import { resetGroups } from "@/lib/sync/groups.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { copy } from "@/content/index.ts";
import { unlockTestVault } from "../../helpers.ts";
import { emptyOutbox } from "../../found-helpers.ts";

beforeAll(unlockTestVault);

beforeEach(async () => {
  resetSyncState();
  resetGroups();
  await clearStore();
  await emptyOutbox();
});

afterEach(() => {
  cleanup();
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
