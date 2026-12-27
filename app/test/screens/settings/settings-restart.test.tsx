import "fake-indexeddb/auto";
import { act, cleanup, screen } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts, toastSnapshot } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { stopRouter } from "@/lib/platform/router.ts";
import { RESTART_LIMIT_MS, RESTART_POLL_MS } from "@/lib/sync/home-server-api.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { fakeTimeouts, tapWhenReady, unlockTestVault } from "../../helpers.ts";
import { renderSettings } from "./render-settings.tsx";
import { fakeUpdates, status } from "./update-fake.ts";

const words = copy.settings;

beforeAll(unlockTestVault);
beforeEach(() => {
  localStorage.clear();
  resetSyncState();
});
afterEach(() => {
  cleanup();
  stopRouter();
  clearToasts();
  vi.useRealTimers();
  document.body.removeAttribute("style");
  vi.unstubAllGlobals();
});

function pass(ms: number) {
  return act(() => vi.advanceTimersByTimeAsync(ms));
}

function messages() {
  return toastSnapshot().map((t) => t.message);
}

async function restart(answer: object = { restarting: true }) {
  const user = fakeTimeouts();
  const server = fakeUpdates(status(), { "/api/restart": answer });
  renderSettings("/settings/server");
  await user.click(await screen.findByRole("button", { name: new RegExp(words.restart) }));
  server.answerNext("away");
  await tapWhenReady(user, words.restart);
  return { server, user };
}

describe("Restart Brain", () => {
  it("shows that it restarts, also from another page, until the home server answers", async () => {
    const { server, user } = await restart();
    expect(await screen.findByText(words.restarting)).toBeVisible();
    await user.click(screen.getByRole("button", { name: copy.common.back }));
    await vi.waitFor(() => expect(location.pathname).toBe("/settings"));
    await pass(RESTART_POLL_MS * 3);
    expect(screen.getByText(words.serverOnline)).toBeVisible();
    server.answerNext(status());

    await pass(RESTART_POLL_MS);

    expect([messages(), server.sent]).toEqual([[words.restarted], [{ path: "/api/restart" }]]);
  });

  it("shows the error after 60 seconds with no answer", async () => {
    await restart();
    await screen.findByText(words.restarting);

    await pass(RESTART_LIMIT_MS);

    expect(messages()).toEqual([words.stillAway]);
    expect(screen.getByText(words.awayTitle)).toBeVisible();
  });

  it("says why when the home server refuses", async () => {
    const error = "An update runs now.";
    await restart({ status: 409, error });
    await vi.waitFor(() => expect(messages()).toEqual([error]));
  });
});
