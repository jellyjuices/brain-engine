import "fake-indexeddb/auto";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { UnsortedBanner } from "@/shell/unsorted-banner/unsorted-banner.tsx";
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
  it("counts captures and ready rows, and not rows that read or wait", async () => {
    groupsServer({
      helper: "on",
      groups: [answerGroup({ state: "working", items: undefined }), splitGroup()],
    });
    await putNotes([
      journal(),
      journal("journal/2026-11-24-0700-early-start.md", "Early start", "2026-11-24T07:00"),
      capture("inbox/2026-11-25-card.md", "Pick up a birthday card", "2026-11-25T09:00:00Z"),
    ]);

    render(<UnsortedBanner />);

    expect(await screen.findByText(copy.nav.toSort(2))).toBeVisible();
  });

  it("does not count a journal entry that waits for a helper, and counts a ready answer", async () => {
    groupsServer({ helper: "off", groups: [answerGroup()] });
    await putNotes([
      journal(),
      capture("inbox/2026-11-25-card.md", "Pick up a birthday card", "2026-11-25T09:00:00Z"),
    ]);

    render(<UnsortedBanner />);

    expect(await screen.findByText(copy.nav.toSort(2))).toBeVisible();
  });
});
