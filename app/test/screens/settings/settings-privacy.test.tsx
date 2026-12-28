import "fake-indexeddb/auto";
import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts, toastSnapshot } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { keepAiChoice, lastAiChoice } from "@/lib/platform/ai-choice.ts";
import { stopRouter } from "@/lib/platform/router.ts";
import { findOnDevice } from "@/lib/search/find-on-device.ts";
import { embedQuery } from "@/lib/search/embed-query.ts";
import { clearStore } from "@/lib/storage/store.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { note, unlockTestVault } from "../../helpers.ts";
import { reply } from "../../shell/shell-setup.tsx";
import { renderSettings } from "./render-settings.tsx";
import { status } from "./update-fake.ts";

vi.mock("@/lib/search/embed-query.ts", () => ({
  embedQuery: vi.fn(() => Promise.resolve(null)),
}));

const words = copy.privacy;
const CLAUDE = { kind: "claude", name: "Claude", has_token: true, last_call: null };
const NO_AGENT = { kind: "none", name: null, has_token: false, last_call: null };

beforeAll(unlockTestVault);

beforeEach(async () => {
  localStorage.clear();
  resetSyncState();
  await clearStore();
});

afterEach(() => {
  cleanup();
  stopRouter();
  clearToasts();
  document.body.removeAttribute("style");
  document.head.querySelector('meta[name="brain-local"]')?.remove();
  vi.unstubAllGlobals();
});

interface Server {
  ai?: boolean;
  agent?: object;
  away?: boolean;
}

function open(path: string, { ai = true, agent = CLAUDE, away = false }: Server = {}) {
  const sent: unknown[] = [];
  const server = { ai, away };
  vi.stubGlobal("fetch", (url: string, init?: RequestInit) => {
    if (server.away) return Promise.reject(new TypeError("offline"));
    if (url === "/api/update") return Promise.resolve(reply(200, status()));
    if (url === "/api/agent") return Promise.resolve(reply(200, agent));
    if (url !== "/api/privacy") return Promise.resolve(reply(404));
    if (init?.method === "PUT") {
      sent.push(JSON.parse(String(init.body)));
      server.ai = (JSON.parse(String(init.body)) as { ai: boolean }).ai;
    }
    return Promise.resolve(reply(200, { ai: server.ai, words: [] }));
  });
  renderSettings(path);
  return { sent, server, user: userEvent.setup({ delay: null }) };
}

function aiSwitch() {
  return screen.findByRole("switch", { name: words.ai.title });
}

function toasts() {
  return toastSnapshot().map((shown) => shown.message);
}

describe("the Privacy page", () => {
  it("opens from the Settings root, which says if AI is on", async () => {
    const { user } = open("/settings");
    await user.click(await screen.findByRole("link", { name: new RegExp(words.aiOn) }));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(words.title);
    expect(await screen.findByText(words.ai.readsClaude("Claude"))).toBeInTheDocument();
  });

  it("asks before AI goes off, then turns it on again with no question", async () => {
    const { sent, user } = open("/settings/privacy");
    await user.click(await aiSwitch());
    const sheet = await screen.findByRole("dialog");
    await user.click(within(sheet).getByRole("button", { name: words.ai.keepOn }));
    expect(sent).toEqual([]);

    await user.click(await aiSwitch());
    await user.click(await screen.findByRole("button", { name: words.ai.turnOff }));
    expect(await screen.findByText(words.ai.readsNone)).toBeInTheDocument();
    expect(lastAiChoice()).toBe(false);

    await user.click(await aiSwitch());
    expect(await screen.findByText(words.ai.readsClaude("Claude"))).toBeInTheDocument();
    expect(sent).toEqual([{ ai: false }, { ai: true }]);
    expect(toasts()).toContain(words.ai.nowOn);
  });

  it("keeps AI as it was when the change cannot reach the home server", async () => {
    const { server, user } = open("/settings/privacy", { ai: false });
    const control = await aiSwitch();
    server.away = true;
    await user.click(control);
    await vi.waitFor(() => expect(toasts()).toContain(words.ai.notChanged));
    expect(control).toHaveAttribute("aria-checked", "false");
  });

  it("opens Linked agent from the AI row on the home server when no agent is linked", async () => {
    const local = document.createElement("meta");
    local.name = "brain-local";
    document.head.append(local);
    open("/settings/privacy", { agent: NO_AGENT });
    expect(await screen.findByRole("link", { name: /No AI reads/ })).toHaveAttribute(
      "href",
      "/settings/server/agent",
    );
    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
  });

  it("opens nothing from that row on another device", async () => {
    open("/settings/privacy", { agent: NO_AGENT });
    expect(await screen.findByText(words.ai.noAgent)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /No AI reads/ })).not.toBeInTheDocument();
  });

  it("shows the last choice and no switch when the home server is away", async () => {
    keepAiChoice(false);
    open("/settings/privacy", { away: true });
    expect(await screen.findByText(words.awaySafe)).toBeInTheDocument();
    expect(screen.getByText(words.ai.off)).toBeInTheDocument();
    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
  });
});

describe("search on this device", () => {
  const notes = [note("topics/health-log.md", "# Visits\n\nBooked the dentist.")];

  it("goes by words and makes no vector when AI is off", async () => {
    vi.mocked(embedQuery).mockClear();
    keepAiChoice(false);
    const found = await findOnDevice("dentist", notes);
    expect(found.notes.map((hit) => hit.path)).toEqual(["topics/health-log.md"]);
    expect(embedQuery).not.toHaveBeenCalled();
  });
});
