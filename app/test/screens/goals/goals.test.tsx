import "fake-indexeddb/auto";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { go } from "@/lib/platform/router.ts";
import { queuedText } from "@/lib/sync/queued-text.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { GoalsScreen } from "@/screens/goals/goals.tsx";
import { endScreenTest, unlockTestVault } from "../../helpers.ts";
import {
  ARCHIVED,
  DONE,
  goalLinks,
  listedGoal,
  openGoals,
  PAUSED,
  serveGoals,
  serveGoalsAndLoseWrites,
  SLEEP,
  SPANISH,
  SQUAT,
  tapUndo,
} from "./goals-setup.tsx";

const ACTIVE = [SQUAT, SPANISH, SLEEP];

beforeAll(unlockTestVault);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-11-05T09:00:00"));
  clearToasts();
  registerWrites();
  go("/goals");
});

afterEach(async () => {
  vi.useRealTimers();
  await endScreenTest();
});

async function startOrder() {
  const user = openGoals();
  await user.click(await screen.findByRole("button", { name: copy.goals.reorder }));
  return user;
}

async function moveSquatDown(user: ReturnType<typeof userEvent.setup>) {
  screen.getByRole("button", { name: copy.common.move(SQUAT.title) }).focus();
  await user.keyboard("{ArrowDown}");
}

function handles() {
  return screen
    .getAllByRole("button", { name: /^Move /u })
    .map((b) => b.getAttribute("aria-label"));
}

describe("Your goals", () => {
  it("lists each active goal in the server order, with its next target and a way in", async () => {
    serveGoals({ goals: ACTIVE });
    openGoals();
    const row = await screen.findByRole("link", { name: /Squat more/u });
    expect([goalLinks(), within(row).getByText("Squat: 285 lb × 8").textContent]).toEqual([
      ["/goal/goals/squat-more.md", "/goal/goals/learn-spanish.md", "/goal/goals/sleep-well.md"],
      "Squat: 285 lb × 8",
    ]);
  });

  it("shows the date of a goal, or that it is back today", async () => {
    const back = { when: "2026-12-20", back: "2026-11-05", backToday: true };
    serveGoals({
      goals: [
        listedGoal("paint-a-room", "Paint a room", { when: "2026-12-20" }),
        listedGoal("run-far", "Run far", { when: "in the summer" }),
        listedGoal("bake-bread", "Bake bread", back),
      ],
    });
    openGoals();
    await screen.findByRole("region", { name: copy.goals.yourGoals });
    expect(screen.getAllByRole("link").map((link) => link.textContent)).toEqual([
      "Paint a roomDec 20",
      "Run farin the summer",
      "Bake breadBack today",
    ]);
  });

  it("is hidden when no goal is active, and the page says how to start one", async () => {
    serveGoals({ goals: [], stopped: [DONE] });
    openGoals();
    expect(await screen.findByText(copy.goals.noGoalsTitle)).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: copy.goals.yourGoals })).toBeNull();
  });
});

describe("Paused, done and archived row", () => {
  it("shows how many goals have stopped and opens their page", async () => {
    serveGoals({ goals: ACTIVE, stopped: [PAUSED, DONE, ARCHIVED] });
    openGoals();
    const row = await screen.findByRole("link", { name: new RegExp(copy.goals.stopped, "u") });
    expect([row.getAttribute("href"), within(row).getByText("3").textContent]).toEqual([
      "/goals/stopped",
      "3",
    ]);
  });
});

describe("Reorder", () => {
  it("is hidden with one active goal, and so is the row of stopped goals", async () => {
    serveGoals({ goals: [SQUAT] });
    openGoals();
    await screen.findByRole("region", { name: copy.goals.yourGoals });
    expect([
      screen.queryByRole("button", { name: copy.goals.reorder }),
      screen.queryByText(copy.goals.stopped),
    ]).toEqual([null, null]);
  });

  it("stops the rows from opening, sends the new order once, and Done keeps it", async () => {
    const orders = serveGoals({ goals: ACTIVE });
    const user = await startOrder();
    expect([handles(), screen.queryAllByRole("link")]).toEqual([
      ["Move Squat more", "Move Learn Spanish", "Move Sleep well"],
      [],
    ]);
    await moveSquatDown(user);
    expect(await screen.findByText(copy.goals.moved)).toBeInTheDocument();
    expect(orders).toEqual([[SPANISH.path, SQUAT.path, SLEEP.path]]);
    await user.click(screen.getByRole("button", { name: copy.common.done }));
    expect(goalLinks()).toEqual([
      "/goal/goals/learn-spanish.md",
      "/goal/goals/squat-more.md",
      "/goal/goals/sleep-well.md",
    ]);
  });

  it("Undo puts the goals back in the old order", async () => {
    serveGoals({ goals: ACTIVE });
    const user = await startOrder();
    await moveSquatDown(user);
    await tapUndo(user);
    await screen.findByText(copy.toast.undone);
    await waitFor(() =>
      expect(handles()).toEqual(["Move Squat more", "Move Learn Spanish", "Move Sleep well"]),
    );
  });

  it("a move made offline still shows when the page opens again", async () => {
    serveGoalsAndLoseWrites({ goals: ACTIVE, stopped: [] });
    const user = await startOrder();
    await moveSquatDown(user);
    await screen.findByText(queuedText());
    cleanup();
    render(<GoalsScreen />);
    await screen.findByRole("region", { name: copy.goals.yourGoals });
    await waitFor(() =>
      expect(goalLinks()).toEqual([
        "/goal/goals/learn-spanish.md",
        "/goal/goals/squat-more.md",
        "/goal/goals/sleep-well.md",
      ]),
    );
  });
});
