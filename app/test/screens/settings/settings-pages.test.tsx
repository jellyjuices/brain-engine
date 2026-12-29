import "fake-indexeddb/auto";
import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts, toastSnapshot } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { stopRouter } from "@/lib/platform/router.ts";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { queueEdit } from "@/lib/sync/edit-send.ts";
import { enqueue } from "@/lib/sync/outbox.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { note, unlockTestVault } from "../../helpers.ts";
import { renderSettings } from "./render-settings.tsx";
import {
  type Answer,
  fakeUpdates,
  NEW,
  OLD,
  ON_NEW,
  READY,
  run,
  status,
  STORAGE,
} from "./update-fake.ts";

const words = copy.settings;
const PLUGINS = {
  plugins: [
    { name: "calendar", title: "Calendar feed", state: "on" },
    { name: "hex", title: "Hex voice input", state: "not set up", fix: "Fill in Address." },
  ],
};
const health = note("areas/health.md", "# Notes\n", { title: "Health and sleep" });

beforeAll(unlockTestVault);

beforeEach(async () => {
  localStorage.clear();
  resetSyncState();
  await clearStore();
  vi.stubGlobal("PublicKeyCredential", {
    isUserVerifyingPlatformAuthenticatorAvailable: () => Promise.resolve(true),
  });
});

afterEach(() => {
  cleanup();
  stopRouter();
  clearToasts();
  document.body.removeAttribute("style");
  vi.unstubAllGlobals();
});

function open(path: string, first: Answer = status(), layout?: "wide") {
  const server = fakeUpdates(
    first,
    { "/api/inbox": { path: "inbox/2026-11-05-call-the-vet.md" } },
    { "/api/storage": STORAGE, "/api/plugins": PLUGINS },
  );
  renderSettings(path, layout);
  return { server, user: userEvent.setup({ delay: null }) };
}

function title() {
  return screen.getByRole("heading", { level: 1 }).textContent;
}

async function goBack(user: ReturnType<typeof userEvent.setup>, to: string) {
  await user.click(screen.getByRole("button", { name: copy.common.back }));
  await vi.waitFor(() => expect(location.pathname).toBe(to));
}

describe("each Settings page by its address", () => {
  it.each([
    ["/settings", words.title, [words.homeServer, words.appSettings]],
    ["/settings/server", words.homeServer, [words.version(OLD), words.checkNow, words.restart]],
    ["/settings/server/storage", words.storage, ["888 MB", "640 MB", "210 MB", "38 MB"]],
    ["/settings/app", words.appSettings, [words.lock, words.care, words.app, words.reload]],
    ["/settings/app/lock", words.lock, [words.lockAfter, words.fingerprint]],
    ["/settings/app/unsent", copy.common.syncing, [copy.sync.allSynced]],
    ["/settings/no-such-page", words.title, [words.homeServer, words.appSettings]],
  ])("%s shows its title and its rows", async (path, heading, rows) => {
    open(path);
    const found = await Promise.all(rows.map((row) => screen.findByText(row)));
    expect(title()).toBe(heading);
    await vi.waitFor(() =>
      expect(found.map((row) => row.closest("[hidden]"))).toEqual(rows.map(() => null)),
    );
  });

  it("back goes up one level at a time from a shared address", async () => {
    const { user } = open("/settings/server/storage");
    await goBack(user, "/settings/server");
    await goBack(user, "/settings");
    expect(title()).toBe(words.title);
  });

  it("a wide screen shows the groups beside the open page, and its row as current", async () => {
    open("/settings", status(), "wide");
    expect(await screen.findByRole("heading", { name: words.homeServer })).toBeVisible();
    expect(screen.getByRole("link", { current: "page" })).toHaveTextContent(words.homeServer);
    expect(screen.queryByRole("button", { name: copy.common.back })).toBeNull();
  });
});

describe("the first page of Settings", () => {
  it("lists what needs the owner above the groups, and each line opens its page", async () => {
    const { user } = open("/settings", status(READY));
    const needs = await screen.findByRole("list", { name: words.needsYou });
    expect(await within(needs).findByText("Hex voice input needs a fix")).toBeVisible();

    await user.click(within(needs).getByRole("link", { name: new RegExp(words.updateReady) }));

    expect([title(), location.pathname]).toEqual([words.homeServer, "/settings/server"]);
  });

  it("offline says so in red, and Try again on Home server finds it again", async () => {
    const { server, user } = open("/settings", "away");
    await user.click(await screen.findByRole("link", { name: new RegExp(words.awayTitle) }));
    await user.click(screen.getByRole("button", { name: copy.common.tryAgain }));
    await vi.waitFor(() =>
      expect(toastSnapshot().map((t) => t.message)).toEqual([words.stillAway]),
    );
    server.answerNext(status());

    await user.click(screen.getByRole("button", { name: copy.common.tryAgain }));

    expect(await screen.findByText(words.connected)).toBeVisible();
  });
});

describe("offline", () => {
  it.each([
    ["/settings/server/storage", words.awayTitle, "888 MB"],
    ["/settings/app", words.app, words.reload],
  ])("%s keeps its page and drops what needs the home server", async (path, shown, gone) => {
    open(path, "away");
    expect(await screen.findByText(shown)).toBeVisible();
    await vi.waitFor(() => expect(screen.queryByText(gone)).toBeNull());
  });

  it("changes that wait stay listed, with no Sync now", async () => {
    await putNotes([health]);
    await queueEdit(health.path, "# Notes\n\n- 2026-11-05 · Slept well\n", health.hash);
    open("/settings/app/unsent", "away");
    expect(await screen.findByText(words.unsentAwayHint)).toBeVisible();
    expect(await screen.findByText("Edited: Health and sleep")).toBeVisible();
    expect(screen.queryByRole("button", { name: words.syncNow })).toBeNull();
  });
});

it("Sync now sends the changes that wait and says that all is synced", async () => {
  registerWrites();
  await enqueue("inbox", { text: "Call the vet" });
  const { server, user } = open("/settings/app/unsent");
  expect(await screen.findByText("Call the vet")).toBeVisible();

  await user.click(await screen.findByRole("button", { name: words.syncNow }));

  await vi.waitFor(() =>
    expect(toastSnapshot().map((t) => t.message)).toEqual([copy.sync.allSynced]),
  );
  expect(server.sent.map(({ path }) => path)).toEqual(["/api/inbox"]);
});

it("App settings offers the new app for this device after an update", async () => {
  const finished = "2126-11-05T15:00:00.000Z";
  open("/settings/app", status({ ...ON_NEW, run: run({ step: "app", state: "done", finished }) }));
  expect(await screen.findByText(words.appReady(NEW))).toBeVisible();
});
