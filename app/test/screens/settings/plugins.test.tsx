import "fake-indexeddb/auto";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts, toastSnapshot } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { stopRouter } from "@/lib/platform/router.ts";
import { clearStore } from "@/lib/storage/store.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { tapWhenFree, unlockTestVault } from "../../helpers.ts";
import {
  ADDRESS,
  ARTICLES,
  CALENDAR,
  FakePlugins,
  FEED,
  FIGMA,
  HEX,
  hexLine,
  hexWith,
  SIGN_IN,
  SLACK,
} from "./plugins-fake.ts";
import { renderSettings } from "./render-settings.tsx";

const words = copy.plugins;
const LIST = "/settings/plugins";
const KEY = "made-up-reading-key";
let user: ReturnType<typeof userEvent.setup>;

beforeAll(unlockTestVault);

beforeEach(async () => {
  localStorage.clear();
  resetSyncState();
  await clearStore();
  user = userEvent.setup({ delay: null });
});

afterEach(() => {
  cleanup();
  stopRouter();
  clearToasts();
  document.body.removeAttribute("style");
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function tap(name: string) {
  return tapWhenFree(user, name);
}

function messages() {
  return toastSnapshot().map(({ message }) => message);
}

async function cardsIn(group: string) {
  const list = await screen.findByRole("list", { name: group });
  return within(list)
    .getAllByRole("button")
    .map((card) => card.textContent);
}

describe("the plugin cards", () => {
  it("say what is connected, and a plugin the app does not know shows with no icon", async () => {
    new FakePlugins({ ...CALENDAR, on: true, state: "on" }, ARTICLES, SLACK);
    renderSettings(LIST);
    expect(await cardsIn(words.connected)).toEqual([
      CALENDAR.title + CALENDAR.does + words.states.connected,
    ]);
    expect(await cardsIn(words.available)).toEqual([
      ARTICLES.title + ARTICLES.does,
      SLACK.title + SLACK.does + words.states.planned,
    ]);
  });

  it("the first page of Settings counts them and names none that is off", async () => {
    new FakePlugins({ ...CALENDAR, on: true, state: "on" }, HEX, SLACK);
    renderSettings("/settings");
    expect(await screen.findByText(words.used(1))).toBeVisible();
    expect(screen.queryByText(new RegExp(`${HEX.title}|${SLACK.title}`))).toBeNull();
  });
});

describe("connect", () => {
  it("the calendar: Copy takes the feed link, which never shows", async () => {
    const server = new FakePlugins(CALENDAR);
    renderSettings(LIST);
    await user.click(await screen.findByRole("button", { name: new RegExp(CALENDAR.title) }));
    await tap(words.connect(CALENDAR.title));
    await tap(words.copyField("Feed link"));
    await tap(words.finish);

    expect(await screen.findByText(CALENDAR.now!)).toBeVisible();
    expect(document.body.innerHTML).not.toContain(FEED);
    expect(await navigator.clipboard.readText()).toBe(FEED);
    expect(server.sent).toEqual([{ copied: "feed_url" }, { on: true }]);
  });

  it("Hex: a bad address is refused, then the line holds the good one", async () => {
    const server = new FakePlugins(HEX);
    renderSettings(`${LIST}/hex/setup`);
    const address = await screen.findByLabelText("Home server address");
    await user.type(address, "127.0.0.1:8787");
    await tap(words.next);
    expect(await screen.findByRole("alert")).toHaveTextContent(words.badAddress);
    await user.clear(address);
    await user.type(address, ADDRESS);
    await tap(words.next);
    expect(await screen.findByText(hexLine(ADDRESS))).toBeVisible();
    await tap(words.copyField("Line for Hex"));
    await tap(words.finish);

    expect(await screen.findByText(HEX.now!)).toBeVisible();
    expect(server.sent).toEqual([
      { setup: { brain_url: ADDRESS } },
      { copied: "script_line" },
      { on: true },
    ]);
  });

  it("a plugin from the plugin folder: its key is sent, then shows only as saved", async () => {
    const server = new FakePlugins(ARTICLES);
    renderSettings(`${LIST}/saved-articles/setup`);
    await user.type(await screen.findByLabelText("Reading app key"), KEY);
    await tap(words.connect(ARTICLES.title));
    await tap(copy.common.done);
    await user.click(await screen.findByRole("button", { name: new RegExp(ARTICLES.title) }));

    expect(await screen.findByText(words.keyOnServer)).toBeVisible();
    expect(document.body.innerHTML).not.toContain(KEY);
    expect(screen.queryByText("Article size")).toBeNull();
    expect(server.sent).toEqual([{ setup: { app_key: KEY }, on: true }]);
  });

  it("Figma: the page says how you connect, and Connect opens the Figma sign-in", async () => {
    const server = new FakePlugins(FIGMA);
    const assign = vi.spyOn(window.location, "assign").mockImplementation(() => {});
    renderSettings(`${LIST}/figma`);
    expect(await screen.findByText(FIGMA.connect!)).toBeVisible();
    await tap(words.connect(FIGMA.title));

    await waitFor(() => expect(assign).toHaveBeenCalledWith(SIGN_IN));
    expect(server.sent).toEqual([]);
  });

  it("is off for a calendar with no feed link yet", async () => {
    const [field] = CALENDAR.setup;
    new FakePlugins({
      ...CALENDAR,
      setup: [{ ...field!, value: undefined, unavailable: true }],
    });
    renderSettings(`${LIST}/calendar`);
    expect(
      await screen.findByRole("button", { name: words.connect(CALENDAR.title) }),
    ).toBeDisabled();
    expect(screen.getByText(CALENDAR.needs!)).toBeVisible();
  });

  it("is not there for a planned plugin, also at its setup address", async () => {
    new FakePlugins(SLACK);
    renderSettings(`${LIST}/slack/setup`);
    expect(await screen.findByText(words.notReady(SLACK.title))).toBeVisible();
    expect(location.pathname).toBe(`${LIST}/slack`);
    expect(screen.queryByRole("button", { name: words.connect(SLACK.title) })).toBeNull();
  });
});

describe("disconnect", () => {
  it.each([
    ["calendar", { ...CALENDAR, on: true, state: "on" as const }],
    ["hex", hexWith(ADDRESS)],
  ])("%s asks first, then offers Connect again", async (name, plugin) => {
    const server = new FakePlugins(plugin);
    renderSettings(`${LIST}/${name}`);
    await tap(words.disconnect(plugin.title));
    const sheet = await screen.findByRole("dialog");
    await waitFor(() => expect(sheet).toHaveStyle({ pointerEvents: "auto" }));
    await user.click(within(sheet).getByRole("button", { name: words.disconnect(plugin.title) }));

    expect(await screen.findByRole("button", { name: words.connect(plugin.title) })).toBeVisible();
    expect(messages()).toEqual([words.disconnected(plugin.title)]);
    expect(server.sent).toEqual([{ on: false }]);
  });
});

describe("a plugin that needs a fix", () => {
  it("one tap puts http:// before a bad address", async () => {
    const server = new FakePlugins(hexWith("home-server:8787"));
    renderSettings(`${LIST}/hex`);
    expect(await screen.findByText(words.broken(HEX.title, "Home server address"))).toBeVisible();
    await tap(words.fixAddress("http://home-server:8787"));

    await waitFor(() => expect(messages()).toEqual([words.fixed(HEX.title)]));
    expect(server.sent).toEqual([{ setup: { brain_url: "http://home-server:8787" } }]);
  });

  it("an old line: the setup starts at the copy step and waits for the paste", async () => {
    const server = new FakePlugins({ ...hexWith(ADDRESS), state: "broken" });
    server.held.hex = hexLine("http://127.0.0.1:9000");
    renderSettings(`${LIST}/hex`);
    expect(await screen.findByText(words.stale(HEX.title))).toBeVisible();
    await tap(words.finish);
    await tap(words.copyField("Line for Hex"));
    expect(await screen.findByText(HEX.setup[1]!.help)).toBeVisible();
    await tap(words.finish);

    expect(await screen.findByText(HEX.now!)).toBeVisible();
    expect(server.sent).toEqual([{ copied: "script_line" }, { on: true }]);
  });
});

describe("when the home server does not answer", () => {
  it("offline says so, and Try again brings the cards back", async () => {
    const server = new FakePlugins(CALENDAR);
    server.fault = "offline";
    renderSettings(LIST);
    expect(await screen.findByText(words.offlineBody)).toBeVisible();
    await tap(copy.common.tryAgain);
    await waitFor(() => expect(messages()).toEqual([words.stillOffline]));
    server.fault = null;
    await tap(copy.common.tryAgain);
    expect(await cardsIn(words.available)).toEqual([CALENDAR.title + CALENDAR.does]);
  });

  it("an error says what did not load", async () => {
    new FakePlugins(CALENDAR).fault = 500;
    renderSettings(LIST);
    expect(await screen.findByText(copy.states.errorTitle(words.yours))).toBeVisible();
  });

  it("a change that is not saved says so and leaves the plugin as it was", async () => {
    const server = new FakePlugins(hexWith("home-server:8787"));
    renderSettings(`${LIST}/hex`);
    const fix = await screen.findByRole("button", {
      name: words.fixAddress("http://home-server:8787"),
    });
    server.fault = "offline";
    await user.click(fix);
    await waitFor(() =>
      expect(toastSnapshot().map(({ message, detail }) => [message, detail])).toEqual([
        [words.stillOffline, words.notSaved],
      ]),
    );
    expect(fix).toBeEnabled();
  });
});
