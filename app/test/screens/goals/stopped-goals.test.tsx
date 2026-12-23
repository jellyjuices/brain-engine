import "fake-indexeddb/auto";
import { screen, within } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { copy } from "@/content/index.ts";
import { go, HOME, startRouter, stopRouter } from "@/lib/platform/router.ts";
import { endScreenTest, unlockTestVault } from "../../helpers.ts";
import { ARCHIVED, DONE, openGoals, PAUSED, serveGoals, SQUAT } from "./goals-setup.tsx";

beforeAll(unlockTestVault);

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

describe("Paused, done and archived page", () => {
  it("shows Paused, Done and Archived in that order", async () => {
    serveGoals({ stopped: [ARCHIVED, DONE, PAUSED] });
    openGoals();
    await screen.findByRole("region", { name: "Paused" });
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "Paused",
      "Done",
      "Archived",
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

  it.each([
    { section: "Paused", goal: PAUSED, row: "Paint a roomBack on Dec 1" },
    { section: "Done", goal: DONE, row: "Run a 10KDone on Oct 12" },
    { section: "Archived", goal: ARCHIVED, row: "Fix the bikeArchived on Jun 3, 2025" },
  ])("a goal under $section says when, with no date on the right, and opens", async (c) => {
    serveGoals({ stopped: [c.goal] });
    openGoals();
    const section = await screen.findByRole("region", { name: c.section });
    const row = within(section).getByRole("link");
    expect([row.textContent, row.getAttribute("href")]).toEqual([c.row, `/goal/${c.goal.path}`]);
  });

  it("says there are none when every goal is active", async () => {
    serveGoals({ goals: [SQUAT] });
    openGoals();
    expect(await screen.findByText(copy.goals.noStopped)).toBeInTheDocument();
  });

  it("Back goes to Goals", async () => {
    serveGoals({ stopped: [DONE] });
    const user = openGoals();
    await user.click(screen.getByRole("button", { name: copy.common.back }));
    expect(await screen.findByRole("heading", { level: 1 })).toHaveTextContent(copy.goals.title);
    expect(location.pathname).toBe("/goals");
  });
});
