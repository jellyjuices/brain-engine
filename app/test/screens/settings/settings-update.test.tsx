import "fake-indexeddb/auto";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts, toastSnapshot } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { list } from "@/lib/sync/outbox.ts";
import { SettingsScreen } from "@/screens/settings/settings.tsx";
import { tapWhenReady, unlockTestVault } from "../../helpers.ts";
import { type Answer, fakeUpdates, NEW, OLD, ON_NEW, READY, run, status } from "./update-fake.ts";

const words = copy.settings;
const ENDED = "2126-11-05T15:00:00.000Z";

beforeAll(unlockTestVault);
beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  clearToasts();
  document.body.removeAttribute("style");
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function open(first: Answer, posts: Record<string, Answer> = {}) {
  const server = fakeUpdates(first, posts);
  render(<SettingsScreen />);
  return { server, user: userEvent.setup({ delay: null }) };
}

function button(name: string) {
  return screen.queryByRole("button", { name });
}

describe("Home server in Settings", () => {
  it("a new setup says that it is not checked yet", async () => {
    open(status({ latest: undefined }));

    expect(await screen.findByText(words.notChecked)).toBeInTheDocument();
  });

  it("says it is loading while the home server has not answered", () => {
    vi.stubGlobal("fetch", () => new Promise(() => undefined));
    render(<SettingsScreen />);

    expect(screen.getByText(copy.states.loading(words.theVersion))).toBeInTheDocument();
  });

  it("offline shows no Check now and no Reload", async () => {
    open("away");

    expect(await screen.findByText(words.versionOffline)).toBeInTheDocument();
    expect([button(words.checkNow), button(words.reload)]).toEqual([null, null]);
  });

  it("reads again when the device is back online", async () => {
    const { server } = open("away");
    await screen.findByText(words.versionOffline);
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    act(() => void window.dispatchEvent(new Event("offline")));
    server.answerNext(status());

    vi.spyOn(navigator, "onLine", "get").mockReturnValue(true);
    act(() => void window.dispatchEvent(new Event("online")));

    expect(await screen.findByText(words.version(OLD))).toBeInTheDocument();
  });

  it("Try again loads the version after a server error", async () => {
    const { server, user } = open({ status: 500, error: "Boom" });
    await screen.findByText(copy.states.errorTitle(words.theVersion));
    server.answerNext(status());

    await user.click(screen.getByRole("button", { name: copy.states.tryAgain }));

    expect(await screen.findByText(words.version(OLD))).toBeInTheDocument();
  });

  it("a git checkout shows the git words and no update, also with a new version", async () => {
    open(status({ ...READY, source: "git" }));

    expect(await screen.findByText(words.gitCheckout)).toBeInTheDocument();
    expect(screen.queryByText(words.updateReady)).toBeNull();
  });

  it("a finished run shows what is new, and the new app for this device", async () => {
    const { user } = open(
      status({ ...ON_NEW, run: run({ step: "app", state: "done", finished: ENDED }) }),
    );
    expect(await screen.findByText(words.appReady(NEW))).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: new RegExp(words.updated(NEW)) }));

    expect(await screen.findByRole("dialog", { name: words.whatsNew(NEW) })).toHaveTextContent(
      "Find opens faster",
    );
  });
});

describe("Check now", () => {
  it("asks once and shows the new version", async () => {
    const { server, user } = open(status(), {
      "/api/update/check": status({ ...READY, checked: "2026-11-05T06:12:00.000Z" }),
    });

    await user.click(await screen.findByRole("button", { name: words.checkNow }));

    expect(await screen.findByText(words.updateReady)).toBeInTheDocument();
    expect(server.sent).toEqual([{ path: "/api/update/check" }]);
  });

  it.each([
    ["no address is set", { status: 409, error: "No release address is set." }, "noUpdateAddress"],
    ["the check did not work", { status: 502, error: "The update check failed." }, "checkFailed"],
    ["the answer got lost on the way", "away", "checkFailed"],
  ] as const)("says so when %s", async (_name, answer, key) => {
    const { user } = open(status(), { "/api/update/check": answer });

    await user.click(await screen.findByRole("button", { name: words.checkNow }));

    expect(await screen.findByText(words[key])).toBeInTheDocument();
  });

  it("says that there is no internet when the home server could not look", async () => {
    const { user } = open(status(), { "/api/update/check": status({ checkFailed: true }) });

    await user.click(await screen.findByRole("button", { name: words.checkNow }));

    expect(await screen.findByText(words.noInternetNotChecked)).toBeInTheDocument();
  });

  it("works on a git checkout", async () => {
    const { user } = open(status({ source: "git" }), {
      "/api/update/check": status({ ...READY, source: "git" }),
    });

    await user.click(await screen.findByRole("button", { name: words.checkNow }));

    expect(await screen.findByText(words.versionOut(NEW))).toBeInTheDocument();
  });
});

describe("Update", () => {
  it("sends the version from the sheet and shows the steps", async () => {
    const { server, user } = open(status(READY), {
      "/api/update": status({ ...READY, run: run() }),
    });
    await user.click(await screen.findByRole("button", { name: new RegExp(words.updateReady) }));

    await tapWhenReady(user, words.update);

    expect(await screen.findByText(words.updating(NEW))).toBeInTheDocument();
    expect(server.sent).toEqual([{ path: "/api/update", body: { version: NEW } }]);
  });

  it("Not now sends nothing", async () => {
    const { server, user } = open(status(READY), { "/api/update/check": status(READY) });
    await user.click(await screen.findByRole("button", { name: new RegExp(words.updateReady) }));
    await tapWhenReady(user, words.notNow);

    await user.click(await screen.findByRole("button", { name: words.checkNow }));

    await vi.waitFor(() => expect(server.sent).toEqual([{ path: "/api/update/check" }]));
  });

  it("Try again after a failed run sends the same version", async () => {
    const reason = "The new version did not start.";
    const failed = status({ ...READY, run: run({ step: "check", state: "failed", reason }) });
    const { server, user } = open(failed, { "/api/update": status({ ...READY, run: run() }) });
    expect(await screen.findByText(new RegExp(reason))).toHaveTextContent(words.versionBack(OLD));

    await user.click(screen.getByRole("button", { name: copy.states.tryAgain }));

    expect(await screen.findByText(words.updating(NEW))).toBeInTheDocument();
    expect(server.sent).toEqual([{ path: "/api/update", body: { version: NEW } }]);
  });

  it("Try again after a failed app step runs only that step", async () => {
    const { server, user } = open(
      status({ ...ON_NEW, run: run({ step: "app", state: "appFailed" }) }),
      { "/api/update/app": status({ ...ON_NEW, run: run({ step: "app" }) }) },
    );

    await user.click(await screen.findByRole("button", { name: copy.states.tryAgain }));

    expect(await screen.findByText(words.updating(NEW))).toBeInTheDocument();
    expect(server.sent).toEqual([{ path: "/api/update/app" }]);
  });

  it("a refused update says why and offers it again", async () => {
    const error = "This version is not the latest one.";
    const { user } = open(status(READY), { "/api/update": { status: 409, error } });
    await user.click(await screen.findByRole("button", { name: new RegExp(words.updateReady) }));

    await tapWhenReady(user, words.update);

    await vi.waitFor(() => expect(toastSnapshot().map((t) => t.message)).toEqual([error]));
    expect(screen.getByText(words.updateReady)).toBeInTheDocument();
  });

  it("an update that did not reach the home server is not kept to send later", async () => {
    const { server, user } = open(status(READY), { "/api/update": "away" });
    await user.click(await screen.findByRole("button", { name: new RegExp(words.updateReady) }));
    server.answerNext("away");

    await tapWhenReady(user, words.update);

    expect(await screen.findByText(words.versionOffline)).toBeInTheDocument();
    expect(await list()).toEqual([]);
  });
});
