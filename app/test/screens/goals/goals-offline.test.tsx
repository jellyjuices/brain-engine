import "fake-indexeddb/auto";
import { screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { go, HOME, startRouter, stopRouter } from "@/lib/platform/router.ts";
import { clearStore } from "@/lib/storage/store.ts";
import { queueGoalFields } from "@/lib/sync/goal-writes.ts";
import { queueNoteDelete } from "@/lib/sync/note-delete-write.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { endScreenTest, unlockTestVault } from "../../helpers.ts";
import {
  DONE,
  goalLinks,
  openGoals,
  serveGoalsAndLoseWrites,
  SLEEP,
  SQUAT,
} from "./goals-setup.tsx";

const BELT = "Buy a lifting belt";
const LIFT = {
  ...SQUAT,
  next: {
    text: BELT,
    done: false,
    path: SQUAT.path,
    goal: SQUAT.path,
    ref: `${SQUAT.path}::${BELT}`,
  },
};

beforeAll(unlockTestVault);

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-11-05T09:00:00") });
  await clearStore();
  clearToasts();
  registerWrites();
  serveGoalsAndLoseWrites({ goals: [LIFT, SLEEP], stopped: [DONE] });
  history.replaceState(null, "", HOME);
  startRouter();
  go("/goals");
});

afterEach(async () => {
  vi.useRealTimers();
  stopRouter();
  await endScreenTest();
});

function pauseSquat() {
  return queueGoalFields({ path: SQUAT.path, base: "h", status: "paused", back: "2026-12-01" });
}

describe("goal changes made offline", () => {
  it("a paused goal leaves Your goals and its to-do leaves the next to-dos", async () => {
    await pauseSquat();
    openGoals();
    await screen.findByRole("region", { name: copy.goals.yourGoals });
    await waitFor(() => expect(goalLinks()).toEqual([`/goal/${SLEEP.path}`]));
    expect([
      screen.queryByText(BELT),
      within(screen.getByRole("link", { name: new RegExp(copy.goals.stopped, "u") })).getByText("2")
        .textContent,
    ]).toEqual([null, "2"]);
  });

  it("a paused goal shows under Paused with its day", async () => {
    await pauseSquat();
    go("/goals/stopped");
    openGoals();
    const section = await screen.findByRole("region", { name: "Paused" });
    expect(within(section).getByRole("link")).toHaveTextContent("Squat moreBack on Dec 1");
  });

  it("a deleted goal leaves the page of stopped goals", async () => {
    await queueNoteDelete(DONE.path);
    go("/goals/stopped");
    openGoals();
    expect(await screen.findByText(copy.goals.noStopped)).toBeInTheDocument();
  });
});
