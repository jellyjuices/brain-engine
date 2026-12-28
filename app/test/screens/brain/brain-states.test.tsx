import "fake-indexeddb/auto";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import styles from "@/components/illustration/illustration.module.css";
import { Toasts } from "@/components/toast/toasts.tsx";
import { clearToasts } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { stopRouter } from "@/lib/platform/router.ts";
import { clearStore } from "@/lib/storage/store.ts";
import { list } from "@/lib/sync/outbox.ts";
import { resetSyncState, syncNow } from "@/lib/sync/sync.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { BrainScreen } from "@/screens/brain/brain.tsx";
import { unlockTestVault } from "../../helpers.ts";
import { reply } from "../../shell/shell-setup.tsx";

type Home = "offline" | "broken" | "up" | "silent";

const EMPTY = { now: "2026-11-05T09:00:00.000Z", notes: [] };
const ALEX = { path: "people/alex.md", title: "Alex", type: "Person", body: "# Notes\n" };

const home = { is: "offline" as Home, notes: EMPTY as object };
const posted: string[] = [];

async function answer(url: string, init?: RequestInit) {
  if (home.is === "offline") throw new TypeError("offline");
  if (home.is === "silent") return new Promise<Response>(() => undefined);
  if (home.is === "broken") return reply(500, { error: "Broken" });
  if (init?.method === "POST") posted.push(`${url} ${String(init.body)}`);
  return reply(200, url.startsWith("/api/notes") ? home.notes : {});
}

async function open(is: Home) {
  home.is = is;
  await syncNow();
  render(
    <>
      <BrainScreen />
      <Toasts />
    </>,
  );
  return userEvent.setup({ delay: null, pointerEventsCheck: 0 });
}

function tryAgain() {
  return screen.getByRole("button", { name: copy.common.tryAgain });
}

function drawings() {
  return document.querySelectorAll(`.${styles.illustration}`).length;
}

beforeAll(async () => {
  registerWrites();
  await unlockTestVault();
});

beforeEach(async () => {
  resetSyncState();
  clearToasts();
  posted.length = 0;
  home.notes = EMPTY;
  vi.stubGlobal("fetch", vi.fn(answer));
  await clearStore();
});

afterEach(() => {
  cleanup();
  stopRouter();
  vi.unstubAllGlobals();
});

describe("Brain tab with no notes", () => {
  it("offline shows the sign in place of Ask, the drawing and no sync line", async () => {
    await open("offline");

    expect(await screen.findByText(copy.states.notesOfflineTitle)).toBeInTheDocument();
    expect(screen.getByText(copy.states.offlineSign)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: copy.ask.title })).toBeNull();
    expect(screen.queryByText(copy.common.offlineSyncing)).toBeNull();
    expect(screen.queryByText(copy.notes.archive)).toBeNull();
    expect(drawings()).toBe(1);
  });

  it("offline, a retry that fails says the device is still offline", async () => {
    const user = await open("offline");
    await screen.findByText(copy.states.notesOfflineTitle);

    await user.click(tryAgain());

    expect(await screen.findByText(copy.states.stillOffline)).toBeInTheDocument();
  });

  it("a to-do added offline waits in the queue, has Undo and syncs later", async () => {
    const user = await open("offline");
    await user.click(await screen.findByRole("button", { name: copy.states.addTodo }));
    await user.type(
      await screen.findByLabelText(copy.states.addTodoSheet.label),
      "Call the dentist",
    );

    await user.click(screen.getByRole("button", { name: copy.states.addTodoSheet.button }));

    expect(await screen.findByRole("button", { name: /^Undo/u })).toBeInTheDocument();
    expect(await list()).toMatchObject([{ kind: "inbox", payload: { text: "Call the dentist" } }]);
    home.is = "up";
    await syncNow();
    expect(await list()).toEqual([]);
    expect(posted).toEqual([expect.stringContaining("Call the dentist")]);
  });

  it("shows the second error text after a failed retry, with the way to Settings", async () => {
    const user = await open("broken");
    await screen.findByText(copy.states.notesError.title);
    expect(screen.queryByRole("button", { name: copy.states.openSettings })).toBeNull();

    await user.click(tryAgain());

    expect(await screen.findByText(copy.states.notesErrorAgain.title)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: copy.states.openSettings })).toBeInTheDocument();
    expect(screen.queryByText(copy.states.offlineSign)).toBeNull();
    expect(drawings()).toBe(1);
  });

  it("starts with the first error text again after a retry that works", async () => {
    const user = await open("broken");
    await user.click(await screen.findByRole("button", { name: copy.common.tryAgain }));
    await screen.findByText(copy.states.notesErrorAgain.title);
    home.is = "up";
    await user.click(tryAgain());
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());

    home.is = "broken";
    await syncNow({ full: true });

    expect(await screen.findByText(copy.states.notesError.title)).toBeInTheDocument();
  });

  it("a retry that works shows the folders", async () => {
    const user = await open("offline");
    await screen.findByText(copy.states.notesOfflineTitle);
    home.is = "up";
    home.notes = { ...EMPTY, notes: [ALEX] };

    await user.click(tryAgain());

    expect(await screen.findByRole("link", { name: /People/u })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText(copy.states.offlineSign)).toBeNull());
  });

  it("while a retry runs the button is busy and a second tap asks nothing", async () => {
    const user = await open("broken");
    await screen.findByText(copy.states.notesError.title);
    home.is = "silent";
    const asked = vi.mocked(fetch);
    asked.mockClear();

    await user.click(tryAgain());
    await user.click(await screen.findByRole("button", { name: copy.common.syncing }));

    function notesAsks() {
      return asked.mock.calls.filter(([url]) => String(url).startsWith("/api/notes"));
    }
    await waitFor(() => expect(notesAsks()).toHaveLength(1));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(notesAsks()).toHaveLength(1);
  });
});
