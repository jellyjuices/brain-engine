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
  ARCHIVED,
  DONE,
  goalLinks,
  openGoals,
  PAUSED,
  serveGoals,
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

function pauseSquat() {
  return queueGoalFields({ path: SQUAT.path, base: "h", status: "paused", back: "2026-12-01" });
}

describe("Paused, done and archived page", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-05T09:00:00"));
    history.replaceState(null, "", HOME);
    startRouter();
    go("/goals");
    go("/goals/stopped");
  });

  afterEach(async () => {
    vi.useRealTimers();
    stopRouter();
    await endScreenTest();
  });

  it("shows Paused, Done and Archived in order, each goal with when it stopped", async () => {
    serveGoals({ stopped: [ARCHIVED, DONE, PAUSED] });
    openGoals();
    await screen.findByRole("region", { name: "Paused" });
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "Paused",
      "Done",
      "Archived",
    ]);
    expect(
      screen.getAllByRole("link").map((row) => [row.textContent, row.getAttribute("href")]),
    ).toEqual([
      ["Paint a roomBack on Dec 1", `/goal/${PAUSED.path}`],
      ["Run a 10KDone on Oct 12", `/goal/${DONE.path}`],
      ["Fix the bikeArchived on Jun 3, 2025", `/goal/${ARCHIVED.path}`],
    ]);
  });

  it("hides a section with no goals, and leaves out the active goals", async () => {
    serveGoals({ goals: [SQUAT], stopped: [DONE] });
    openGoals();
    await screen.findByRole("region", { name: "Done" });
    expect([
      screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent),
      screen.queryByText(SQUAT.title),
    ]).toEqual([["Done"], null]);
  });

  it("Back goes to Goals", async () => {
    serveGoals({ stopped: [DONE] });
    const user = openGoals();
    await user.click(screen.getByRole("button", { name: copy.common.back }));
    expect(await screen.findByRole("heading", { level: 1 })).toHaveTextContent(copy.goals.title);
    expect(location.pathname).toBe("/goals");
  });
});

describe("goal changes made offline", () => {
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
