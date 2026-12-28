import "fake-indexeddb/auto";
import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { list } from "@/lib/sync/outbox.ts";
import { resetGroups } from "@/lib/sync/groups.ts";
import { resetServerGuesses } from "@/lib/sync/server-guesses.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { closeSheets } from "../../close-sheets.ts";
import { capture, journal } from "../../found-helpers.ts";
import { endScreenTest, note, NOW, unlockTestVault } from "../../helpers.ts";
import { resetShell } from "../../shell/shell-setup.tsx";
import {
  ONE_PART,
  openApp,
  pressBack,
  resizeTo,
  SMALL,
  TWO_PARTS,
} from "../../shell/split/wide-shell.tsx";

const WAX = "Wax the old frame @Cycling tomorrow";
const POLISH = "Polish the rim";
const WAX_PATH = "inbox/2026-11-25-0915-wax-the-old-frame.md";
const POLISH_PATH = "inbox/2026-11-25-0910-polish-the-rim.md";

const cycling = note("topics/cycling.md", "# Notes\n", { type: "Topic", title: "Cycling" });
const wax = capture(WAX_PATH, WAX, "2026-11-25T09:15:00Z");
const polish = capture(POLISH_PATH, POLISH, "2026-11-25T09:10:00Z");
const entry = journal();

function opened() {
  return new URLSearchParams(location.search).get("open");
}

function inList() {
  return within(screen.getByRole("region", { name: copy.nav.inbox }));
}

function row(name: string) {
  return inList().findByRole("link", { name: new RegExp(name, "u") });
}

async function openPart() {
  return within(await screen.findByRole("region", { name: copy.inbox.sortTitle }));
}

async function deleteOpen(user: ReturnType<typeof userEvent.setup>) {
  const part = await openPart();
  await user.click(part.getByRole("button", { name: copy.common.delete }));
  await waitFor(async () => expect(await list()).not.toEqual([]));
}

function syncedAway(gone: typeof wax) {
  return act(() => putNotes([{ ...gone, status: "deprecated" }]));
}

beforeAll(async () => {
  await unlockTestVault();
  registerWrites();
});

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${NOW}T09:00:00`));
  vi.stubGlobal(
    "fetch",
    vi.fn(() => Promise.reject(new TypeError("offline"))),
  );
  resetGroups();
  resetServerGuesses();
  await clearStore();
  await putNotes([cycling, wax, polish]);
});

afterEach(async () => {
  await endScreenTest();
  await closeSheets();
  clearToasts();
  resetShell();
  resizeTo(64);
});

describe("Inbox in two parts", () => {
  it("an open row with a sure guess never files itself", async () => {
    const user = userEvent.setup({ delay: null });
    openApp(TWO_PARTS, "/inbox");
    await user.click(await row(WAX));
    const part = await openPart();
    expect(await part.findByRole("button", { name: copy.sort.sortTo("Cycling") })).toBeVisible();
    await user.click(await row(POLISH));
    await user.click(await row(WAX));
    expect(await list()).toEqual([]);
    expect(await row(WAX)).toHaveAttribute("aria-current", "page");
  });

  it("a filed row opens the next one, the last one leaves an empty Inbox", async () => {
    const user = userEvent.setup({ delay: null });
    openApp(TWO_PARTS, "/inbox");
    await deleteOpen(user);
    await syncedAway(wax);
    expect((await openPart()).getByRole("heading")).toHaveTextContent(POLISH);
    expect(opened()).toBe(POLISH_PATH);
    await pressBack();
    expect([location.pathname, location.search]).toEqual(["/inbox", ""]);
    await deleteOpen(user);
    await syncedAway(polish);
    expect(await screen.findByText(copy.inbox.empty)).toBeVisible();
    expect(screen.queryByRole("region", { name: copy.inbox.sortTitle })).toBeNull();
  });

  it("a found row stays in the list, is not the open row and opens its own page", async () => {
    const user = userEvent.setup({ delay: null });
    await clearStore();
    await putNotes([entry]);
    openApp(TWO_PARTS, "/inbox");
    const found = await row("Walk after work");
    expect(screen.queryByRole("region", { name: copy.inbox.sortTitle })).toBeNull();
    await user.click(found);
    expect(location.pathname).toBe(`/note/${entry.path}`);
  });
});

describe("Inbox in one part and on a small screen", () => {
  it("a pick shows the sort steps with a back button", async () => {
    const user = userEvent.setup({ delay: null });
    openApp(ONE_PART, "/inbox");
    await user.click(await screen.findByText(POLISH));
    expect(opened()).toBe(POLISH_PATH);
    await user.click(screen.getByRole("button", { name: copy.common.back }));
    await waitFor(() => expect(location.search).toBe(""));
  });

  it("on a small screen a tap opens the sort sheet", async () => {
    const user = userEvent.setup({ delay: null });
    openApp(SMALL, "/inbox");
    await user.click(await screen.findByText(POLISH));
    expect(await screen.findByRole("dialog", { name: copy.inbox.sortTitle })).toBeVisible();
    expect(location.search).toBe("");
  });
});
