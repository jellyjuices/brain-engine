import "fake-indexeddb/auto";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { SettingsScreen } from "@/screens/settings/settings.tsx";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { queueEdit } from "@/lib/sync/edit-send.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { note, unlockTestVault } from "../../helpers.ts";

const health = note("areas/health.md", "# Notes\n", { title: "Health and sleep" });

beforeAll(unlockTestVault);

beforeEach(async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(() => Promise.reject(new TypeError("offline"))),
  );
  resetSyncState();
  await clearStore();
  await putNotes([health]);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("a waiting change in Settings", () => {
  it("names the note by its title", async () => {
    await queueEdit(health.path, "# Notes\n\n- 2026-11-05 · Slept well\n", health.hash);

    render(<SettingsScreen />);

    expect(await screen.findByText("Edited: Health and sleep")).toBeInTheDocument();
  });
});
