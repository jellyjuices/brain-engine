import { render, screen, waitFor } from "@testing-library/react";
import type userEvent from "@testing-library/user-event";
import { expect, vi } from "vitest";
import type { GoalRow, GoalTarget, GoalView } from "@shared/todos/index.ts";
import { clearToasts, toastSnapshot } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { closeAllLayers } from "@/lib/platform/back-stack.ts";
import { go } from "@/lib/platform/router.ts";
import { clearStore } from "@/lib/storage/store.ts";
import { list, remove } from "@/lib/sync/outbox.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { GoalScreen } from "@/screens/goal/goal.tsx";
import { endScreenTest, settleSync } from "../../helpers.ts";
import { reply } from "../../shell/shell-setup.tsx";
import { SAMPLE_GOAL } from "../goals/goal-fixture.ts";

export const GOAL = SAMPLE_GOAL.path;
export const UNDO_ID = "4f1c9a2e";

const NOTES = { now: "2026-11-05T09:00:00.000Z", notes: [] };

export function row(text: string, done = false): GoalRow {
  return { text, done, ...(done && { doneAt: "2026-10-18" }) };
}

export function target(text: string, rows: GoalRow[] = []): GoalTarget {
  return { text, done: false, path: GOAL, goal: GOAL, rows };
}

export const SQUAT_GOAL: GoalView = {
  ...SAMPLE_GOAL,
  areas: ["fitness"],
  targets: [
    target("Squat", [row("275 lb × 8", true), row("285 lb × 8"), row("295 lb × 8")]),
    target("Wear the green linen shirt"),
  ],
};

export interface GoalServer {
  goal: GoalView | Record<string, unknown>;
  offline: boolean;
  answers: Record<string, () => Response>;
  sent: (path: string) => unknown[];
}

export async function startGoalServer(goal: GoalServer["goal"]): Promise<GoalServer> {
  const calls: { url: string; body: unknown }[] = [];
  const server: GoalServer = {
    goal,
    offline: false,
    answers: {},
    sent: (path) => calls.filter((call) => call.url === path).map((call) => call.body),
  };
  function answer(url: string) {
    const own = server.answers[url];
    if (own) return own();
    if (url.startsWith("/api/goals/")) return reply(200, server.goal);
    if (url.startsWith("/api/notes")) return reply(200, NOTES);
    return reply(200, { line: "Done", undo_id: UNDO_ID });
  }
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    if (server.offline) throw new TypeError("offline");
    calls.push({ url, body: init?.body ? (JSON.parse(String(init.body)) as unknown) : undefined });
    return answer(url);
  });
  clearToasts();
  resetSyncState();
  await clearStore();
  await Promise.all((await list()).map((item) => remove(item.id)));
  registerWrites();
  go("/goal/goals/sample-goal.md");
  return server;
}

export function openGoal() {
  return render(<GoalScreen />);
}

export async function openSheetWith(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(await screen.findByRole("button", { name }));
  await waitFor(() => expect(screen.getByRole("dialog")).toHaveStyle({ pointerEvents: "auto" }));
}

export async function endGoalTest() {
  closeAllLayers();
  await settleSync();
  screen.queryByRole("button", { name: copy.goals.fields.leave })?.click();
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  clearToasts();
  await endScreenTest();
}

export async function lastToast() {
  await vi.waitFor(() => expect(toastSnapshot()).not.toEqual([]));
  const shown = toastSnapshot().at(-1)!;
  return {
    message: shown.message,
    detail: shown.detail,
    areas: shown.areas,
    actions: shown.actions.map((action) => action.label),
    tap: (label: string) => shown.actions.find((action) => action.label === label)?.onClick(),
  };
}
