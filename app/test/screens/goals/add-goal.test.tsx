import "fake-indexeddb/auto";
import { screen, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts, toastSnapshot } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { closeAllLayers } from "@/lib/platform/back-stack.ts";
import { go, HOME, startRouter, stopRouter } from "@/lib/platform/router.ts";
import { clearStore } from "@/lib/storage/store.ts";
import { queuedText } from "@/lib/sync/queued-text.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { endScreenTest, unlockTestVault } from "../../helpers.ts";
import { reply } from "../../shell/shell-setup.tsx";
import { openGoals } from "./goals-setup.tsx";

const words = copy.goals.addSheet;
const MADE = { path: "goals/learn-spanish.md", title: "Learn Spanish", type: "Goal" };

function serveNewGoal(answer: () => Response) {
  const sent: unknown[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      if (url === "/api/goals") return reply(200, { goals: [], stopped: [] });
      if (!url.startsWith("/api/notes")) return reply(404, { error: "No" });
      if (!init?.body) return reply(200, { now: "2026-11-05T09:00:00.000Z", notes: [MADE] });
      sent.push(JSON.parse(String(init.body)));
      return answer();
    }),
  );
  return sent;
}

beforeAll(unlockTestVault);

beforeEach(async () => {
  resetSyncState();
  await clearStore();
  clearToasts();
  registerWrites();
  history.replaceState(null, "", HOME);
  startRouter();
  go("/goals");
});

afterEach(async () => {
  closeAllLayers();
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  stopRouter();
  await endScreenTest();
});

async function openSheet() {
  const user = openGoals();
  await user.click(screen.getByRole("button", { name: copy.goals.addGoal }));
  await waitFor(() => expect(screen.getByRole("dialog")).toHaveStyle({ pointerEvents: "auto" }));
  return user;
}

async function addSpanish() {
  const user = await openSheet();
  await user.type(screen.getByRole("textbox", { name: words.label }), "Learn  Spanish{Enter}");
}

describe("Add a goal", () => {
  it("cannot save with no name", async () => {
    serveNewGoal(() => reply(200, { path: MADE.path, created: true }));
    await openSheet();
    expect(screen.getByRole("dialog", { name: words.title })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: words.button })).toBeDisabled();
  });

  it("sends only the title, opens the new goal and shows no toast", async () => {
    const sent = serveNewGoal(() => reply(200, { path: MADE.path, created: true }));
    await addSpanish();
    await waitFor(() => expect(location.pathname).toBe(`/goal/${MADE.path}`));
    expect([sent, toastSnapshot()]).toEqual([
      [{ type: "Goal", title: "Learn Spanish", areas: [] }],
      [],
    ]);
  });

  it("with the name of a goal that is there opens that goal and says so, with no Undo", async () => {
    const path = "goals/speak-spanish.md";
    serveNewGoal(() => reply(200, { path, created: false, undo_id: "4f1c9a2e" }));
    await addSpanish();
    await waitFor(() => expect(location.pathname).toBe(`/goal/${path}`));
    await waitFor(() => expect(toastSnapshot()).not.toEqual([]));
    expect(toastSnapshot().map(({ message, actions }) => [message, actions])).toEqual([
      ["You already have this goal", []],
    ]);
  });

  it("waits on this device when offline, and stays on Goals", async () => {
    serveNewGoal(() => {
      throw new TypeError("offline");
    });
    await addSpanish();
    expect(await screen.findByText(queuedText())).toBeInTheDocument();
    expect(location.pathname).toBe("/goals");
  });

  it("says so when the home server refuses it, and stays on Goals", async () => {
    serveNewGoal(() => reply(400, { error: "No" }));
    await addSpanish();
    expect(await screen.findByText(copy.toast.rejected)).toBeInTheDocument();
    expect(location.pathname).toBe("/goals");
  });
});
