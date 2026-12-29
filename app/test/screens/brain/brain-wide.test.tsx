import "fake-indexeddb/auto";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { list, remove } from "@/lib/sync/outbox.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { closeSheets } from "../../close-sheets.ts";
import { endScreenTest, note, unlockTestVault } from "../../helpers.ts";
import { typeMore } from "../../live-box.ts";
import { reply, resetShell } from "../../shell/shell-setup.tsx";
import { openApp, pressBack, resizeTo, SMALL, TWO_PARTS } from "../../shell/split/wide-shell.tsx";

const HEALTH = note("areas/health.md", "# Notes\n\nAsk [Alex](../people/alex.md) about sleep.\n", {
  title: "Health",
  type: "Area",
});
const HOUSE = note("areas/house.md", "# Notes\n\nPaint the porch.\n", {
  title: "House",
  type: "Area",
});
const ALEX = note("people/alex.md", "# Notes\n", { title: "Alex", type: "Person" });

const server = { notes: [] as object[], sent: "" };

function region(name: string) {
  return screen.findByRole("region", { name });
}

async function row(part: string, name: string) {
  return within(await region(part)).findByRole("link", { name: new RegExp(name, "u") });
}

async function heading(part: string, name: string) {
  return within(await region(part)).findByRole("heading", { level: 1, name });
}

function open(path: string, rem = TWO_PARTS) {
  openApp(rem, path);
  return userEvent.setup({ delay: null, pointerEventsCheck: 0 });
}

beforeAll(async () => {
  await unlockTestVault();
  registerWrites();
});

beforeEach(async () => {
  resetSyncState();
  server.notes = [HEALTH, HOUSE, ALEX];
  server.sent = "";
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      if (init?.method) server.sent += String(init.body);
      if (url.startsWith("/api/notes"))
        return reply(200, { now: "2026-11-05T09:00:00.000Z", notes: server.notes });
      throw new TypeError("offline");
    }),
  );
  await clearStore();
  await putNotes([HEALTH, HOUSE, ALEX]);
  await Promise.all((await list()).map((item) => remove(item.id)));
});

afterEach(async () => {
  await endScreenTest();
  await closeSheets();
  clearToasts();
  resetShell();
  resizeTo(64);
});

describe("Brain in two parts", () => {
  it("shows the first folder beside the folders, and goes from folder to note", async () => {
    const user = open("/brain");
    expect(await heading(copy.notes.folders.areas, copy.notes.folders.areas)).toBeVisible();
    const inFolder = within(await region(copy.notes.folders.areas));
    expect(inFolder.queryByRole("button", { name: copy.common.back })).toBeNull();

    await user.click(await row(copy.notes.folders.areas, "Health"));

    expect(location.pathname).toBe(`/note/${HEALTH.path}`);
    expect(await heading("Health", "Health")).toBeVisible();
    expect(await row(copy.nav.brain, "Health")).toHaveAttribute("aria-current", "page");
    const part = within(await region("Health"));
    expect(part.queryByRole("button", { name: copy.common.back })).toBeNull();
    expect(part.getByRole("button", { name: copy.common.edit })).toBeVisible();
  });

  it("a pick of another folder replaces the pick, so one back shows the first folder", async () => {
    const user = open("/brain");
    await user.click(await row(copy.nav.brain, copy.notes.folders.areas));
    await user.click(await row(copy.nav.brain, copy.notes.folders.people));
    expect(await row(copy.notes.folders.people, "Alex")).toBeVisible();

    await pressBack();

    expect(location.pathname).toBe("/brain");
    expect(await row(copy.notes.folders.areas, "Health")).toBeVisible();
  });

  it("a link inside the note opens that note beside its own folder", async () => {
    const user = open(`/note/${HEALTH.path}`);
    await user.click(await within(await region("Health")).findByRole("link", { name: "Alex" }));

    expect(location.pathname).toBe(`/note/${ALEX.path}`);
    expect(await heading("Alex", "Alex")).toBeVisible();
    expect(await row(copy.nav.brain, "Alex")).toHaveAttribute("aria-current", "page");
  });

  it("a pick of another note saves the text in the open editor first", async () => {
    const user = open(`/note/${HEALTH.path}`);
    await user.click(await screen.findByRole("button", { name: copy.common.edit }));
    typeMore(await screen.findByRole("textbox", { name: copy.notes.editNote }), " Sleep early.");

    await user.click(await row(copy.nav.brain, "House"));

    expect(await heading("House", "House")).toBeVisible();
    await waitFor(() => expect(server.sent).toContain("Sleep early."), { timeout: 4000 });
  });

  it("a deleted note leaves its folder beside the folders", async () => {
    const user = open("/brain/people");
    await user.click(await row(copy.notes.folders.people, "Alex"));
    await user.click(await screen.findByRole("button", { name: copy.notes.options }));
    await user.click(await screen.findByRole("button", { name: copy.common.delete }));
    server.notes = [HEALTH, HOUSE];
    await user.click(await screen.findByRole("button", { name: copy.common.delete }));

    await waitFor(() => expect(location.pathname).toBe("/brain/people"));
    expect(await region(copy.notes.folders.people)).toBeVisible();
    expect(screen.queryByText(copy.notes.missingTitle)).toBeNull();
  });

  it("with no notes the folders give way to one way to add", async () => {
    server.notes = [];
    await clearStore();
    open("/brain");
    expect(await screen.findByText(copy.notes.brainEmpty.title)).toBeVisible();
    expect(screen.getByRole("button", { name: copy.notes.addIn.people })).toBeVisible();
    expect(screen.queryByRole("region", { name: copy.notes.folders.areas })).toBeNull();
  });
});

describe("Brain on a small screen", () => {
  it("shows one part, with a back button on a note", async () => {
    const user = open("/brain", SMALL);
    await user.click(await screen.findByRole("link", { name: /Areas/u }));
    await user.click(await screen.findByRole("link", { name: /Health/u }));

    expect(await screen.findByRole("heading", { level: 1, name: "Health" })).toBeVisible();
    expect(screen.queryByRole("region", { name: copy.nav.brain })).toBeNull();
    expect(screen.queryByRole("button", { name: copy.common.edit })).toBeNull();
    expect(screen.getByRole("button", { name: copy.common.back })).toBeVisible();
  });
});
