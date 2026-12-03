import "fake-indexeddb/auto";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { InboxBanner } from "@/shell/inbox-banner/inbox-banner.tsx";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { resetGroups } from "@/lib/sync/groups.ts";
import { copy } from "@/content/index.ts";
import { unlockTestVault } from "../../helpers.ts";
import {
  answerGroup,
  capture,
  emptyOutbox,
  groupsServer,
  journal,
  splitGroup,
} from "../../found-helpers.ts";

beforeAll(unlockTestVault);

beforeEach(async () => {
  resetGroups();
  await clearStore();
  await emptyOutbox();
});

afterEach(() => {
  cleanup();
  vi.stubGlobal("fetch", () => Promise.reject(new TypeError("offline")));
});

describe("the to sort banner with helper rows", () => {
  it("counts captures and every journal row, whether it reads or is ready", async () => {
    groupsServer({
      helper: "on",
      groups: [answerGroup({ state: "working", items: undefined }), splitGroup()],
    });
    await putNotes([
      journal(),
      journal("journal/2026-11-24-0700-early-start.md", "Early start", "2026-11-24T07:00"),
      capture("inbox/2026-11-25-card.md", "Pick up a birthday card", "2026-11-25T09:00:00Z"),
    ]);

    render(<InboxBanner />);

    await vi.waitFor(() => {
      expect(screen.getByText(copy.nav.toSort(4))).toBeVisible();
    });
  });

  it("counts a journal that waits for a helper and a ready answer", async () => {
    groupsServer({ helper: "off", groups: [answerGroup()] });
    await putNotes([
      journal(),
      capture("inbox/2026-11-25-card.md", "Pick up a birthday card", "2026-11-25T09:00:00Z"),
    ]);

    render(<InboxBanner />);

    await vi.waitFor(() => {
      expect(screen.getByText(copy.nav.toSort(3))).toBeVisible();
    });
  });

  it("counts a journal row in the reading state on the banner", async () => {
    groupsServer({ helper: "on", groups: [] });
    await putNotes([
      capture("inbox/2026-11-25-card.md", "Pick up a birthday card", "2026-11-25T09:00:00Z"),
      journal(),
    ]);

    render(<InboxBanner />);

    await vi.waitFor(() => {
      expect(screen.getByText(copy.nav.toSort(2))).toBeVisible();
    });
  });
});
