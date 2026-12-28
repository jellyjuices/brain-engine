import "fake-indexeddb/auto";
import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts, toastSnapshot } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { stopRouter } from "@/lib/platform/router.ts";
import { clearStore } from "@/lib/storage/store.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { unlockTestVault } from "../../helpers.ts";
import { reply } from "../../shell/shell-setup.tsx";
import { renderSettings } from "./render-settings.tsx";
import { status } from "./update-fake.ts";

const words = copy.privacy.intake;
const PARTS = [
  { part: "now", level: "full" },
  { part: "wellbeing", level: "headline" },
];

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
  vi.unstubAllGlobals();
});

function open(path: string, server: { away?: boolean; refuse?: boolean } = {}) {
  const sent: unknown[] = [];
  vi.stubGlobal("fetch", (url: string, init?: RequestInit) => {
    if (server.away) return Promise.reject(new TypeError("offline"));
    if (url === "/api/update") return Promise.resolve(reply(200, status()));
    if (url !== "/api/intake/privacy") return Promise.resolve(reply(404));
    if (init?.method !== "PUT") return Promise.resolve(reply(200, { parts: PARTS }));
    sent.push(JSON.parse(String(init.body)));
    if (server.refuse) return Promise.reject(new TypeError("offline"));
    return Promise.resolve(reply(200, { parts: PARTS }));
  });
  renderSettings(path);
  return { sent, user: userEvent.setup({ delay: null }) };
}

function row(part: "now" | "wellbeing") {
  return screen.findByRole("button", { name: new RegExp(words.parts[part].about) });
}

async function pick(user: ReturnType<typeof userEvent.setup>, level: "skip") {
  await user.click(await row("now"));
  await user.click(
    await screen.findByRole("button", { name: new RegExp(words.levels[level].title) }),
  );
}

function toasts() {
  return toastSnapshot().map((shown) => shown.message);
}

describe("Intake summarization", () => {
  it("saves a pick and says where it went", async () => {
    const { sent, user } = open("/settings/privacy/intake");
    await pick(user, "skip");
    expect(sent).toEqual([{ part: "now", level: "skip" }]);
    expect(await row("now")).toHaveTextContent(words.levels.skip.title);
    expect(toasts()).toContain(words.saved(words.parts.now.title, words.levels.skip.title));
  });

  it("puts the old level back when the pick fails", async () => {
    const { user } = open("/settings/privacy/intake", { refuse: true });
    await pick(user, "skip");
    await vi.waitFor(() => expect(toasts()).toContain(words.notSaved));
    expect(await row("now")).toHaveTextContent(words.levels.full.title);
  });

  it("opens nothing offline", async () => {
    open("/settings/privacy/intake", { away: true });
    expect(await screen.findByText(copy.settings.awayTitle)).toBeInTheDocument();
    expect(screen.queryByText(words.parts.now.about)).not.toBeInTheDocument();
  });
});
