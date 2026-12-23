import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, vi } from "vitest";
import type { GoalLists, GoalSummary } from "@shared/todos/index.ts";
import { Toasts } from "@/components/toast/toasts.tsx";
import { GoalsScreen } from "@/screens/goals/goals.tsx";
import { reply } from "../../shell/shell-setup.tsx";

export function listedGoal(
  slug: string,
  title: string,
  more: Partial<GoalSummary> = {},
): GoalSummary {
  return {
    path: `goals/${slug}.md`,
    title,
    status: more.state ?? "active",
    state: "active",
    backToday: false,
    percent: 0,
    done: 0,
    total: 1,
    recent: 0,
    areas: ["fitness"],
    subgoals: [],
    decisions: [],
    ...more,
  };
}

export const SQUAT = listedGoal("squat-more", "Squat more", { lead: "Squat: 285 lb × 8" });
export const SPANISH = listedGoal("learn-spanish", "Learn Spanish", { areas: [] });
export const SLEEP = listedGoal("sleep-well", "Sleep well");

export const PAUSED = listedGoal("paint-a-room", "Paint a room", {
  state: "paused",
  back: "2026-12-01",
  lead: "Pick a colour",
  when: "2027-01-10",
});
export const DONE = listedGoal("run-a-10k", "Run a 10K", { state: "done", stopped: "2026-10-12" });
export const ARCHIVED = listedGoal("fix-the-bike", "Fix the bike", {
  state: "archived",
  stopped: "2025-06-03",
});

export function serveGoals(lists: Partial<GoalLists>) {
  const orders: string[][] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      if (url === "/api/goals") return reply(200, { goals: [], stopped: [], ...lists });
      if (url === "/api/undo") return reply(200, { line: "Undone" });
      if (url !== "/api/goal-order") return reply(404, { error: "No" });
      orders.push(JSON.parse(String(init?.body)).paths);
      return reply(200, { undo_id: "1f2e3d4c" });
    }),
  );
  return orders;
}

export function serveGoalsAndLoseWrites(lists: GoalLists) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      if (url === "/api/goals") return reply(200, lists);
      throw new TypeError("offline");
    }),
  );
}

export function openGoals() {
  render(
    <>
      <GoalsScreen />
      <Toasts />
    </>,
  );
  return userEvent.setup({ delay: null });
}

export async function tapUndo(user: ReturnType<typeof userEvent.setup>) {
  const undo = await screen.findByRole("button", { name: /^Undo: /u });
  const toasts = screen.getByRole("region", { name: /Notifications/u });
  await waitFor(() => expect(toasts).not.toHaveStyle({ pointerEvents: "none" }));
  await user.click(undo);
}

export function goalLinks(): (string | null)[] {
  return screen
    .getAllByRole("link")
    .map((link) => link.getAttribute("href"))
    .filter((href) => href?.startsWith("/goal/") ?? false);
}
