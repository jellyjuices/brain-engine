import "fake-indexeddb/auto";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { copy } from "@/content/index.ts";
import { stopRouter } from "@/lib/platform/router.ts";
import { clearStore } from "@/lib/storage/store.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { unlockTestVault } from "../../helpers.ts";
import { renderSettings } from "./render-settings.tsx";
import { fakeUpdates, status } from "./update-fake.ts";

const words = copy.settings;

beforeAll(unlockTestVault);

beforeEach(async () => {
  localStorage.clear();
  resetSyncState();
  await clearStore();
  fakeUpdates(status(), {}, {});
});

afterEach(() => {
  cleanup();
  stopRouter();
  vi.unstubAllGlobals();
});

describe("Settings on a wide screen", () => {
  it("opens a group and its subpage beside the groups, and goes back", async () => {
    renderSettings("/settings", "wide");
    const user = userEvent.setup({ delay: null });
    await user.click(await screen.findByRole("link", { name: new RegExp(words.appSettings, "u") }));
    expect(await screen.findByRole("heading", { name: words.appSettings })).toBeVisible();
    await waitFor(() => expect(location.pathname).toBe("/settings/app"));
    await user.click(await screen.findByRole("link", { name: new RegExp(`^${words.lock}`, "u") }));
    expect(await screen.findByRole("heading", { name: words.lock })).toBeVisible();
    expect(screen.getByRole("heading", { name: words.title })).toBeVisible();

    await user.click(screen.getByRole("button", { name: copy.common.back }));

    await waitFor(() => expect(location.pathname).toBe("/settings/app"));
    expect(screen.getByRole("heading", { name: words.appSettings })).toBeVisible();
    expect(screen.getByRole("heading", { name: words.title })).toBeVisible();
  });
});
