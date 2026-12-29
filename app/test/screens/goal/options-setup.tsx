import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import type { GoalView } from "@shared/todos/index.ts";
import { clearToasts } from "@/components/toast/toast-store.ts";
import { startRouter } from "@/lib/platform/router.ts";
import { putNotes } from "@/lib/storage/store.ts";
import { note } from "../../helpers.ts";
import { reply } from "../../shell/shell-setup.tsx";
import { SAMPLE_GOAL } from "../goals/goal-fixture.ts";
import {
  GOAL,
  lastToast,
  openGoal,
  openSheetWith,
  startGoalServer,
  UNDO_ID,
  type GoalServer,
} from "./goal-setup.tsx";

export const FIELDS_URL = "/api/goal-fields";

export const SLEEP = { path: "goals/sleep-well.md", title: "Sleep well", areas: ["health"] };

const NOTES = [
  note(GOAL, "# To-dos\n\n- [ ] Pack a sample bag\n", { type: "Goal", title: SAMPLE_GOAL.title }),
  note(SLEEP.path, "", { type: "Goal", title: SLEEP.title, meta: { areas: SLEEP.areas } }),
  note("goals/cook-more.md", "", {
    type: "Goal",
    title: "Cook more",
    meta: { status: "archived" },
  }),
  note(".archive/learn-chess.md", "", { type: "Goal", title: "Learn chess" }),
  note("projects/sample-project.md", "", { type: "Project", title: "Sample project" }),
  note("areas/fitness.md", "", { type: "Area", title: "Fitness" }),
  note("areas/health.md", "", { type: "Area", title: "Health" }),
];

function hashAfter(server: GoalServer) {
  return `${String(server.goal.hash)}+`;
}

export function changeElsewhere(server: GoalServer, fields: Partial<GoalView>) {
  server.goal = { ...server.goal, ...fields, hash: hashAfter(server) };
}

function checkHash(server: GoalServer) {
  const { path: _path, base, ...fields } = server.sent(FIELDS_URL).at(-1) as Record<string, string>;
  if (base !== server.goal.hash)
    return reply(409, { error: "This goal changed since you read it." });
  const state = fields.status ?? server.goal.state;
  const stopped = ["done", "archived"].includes(String(state)) ? "2026-11-05" : undefined;
  server.goal = { ...server.goal, ...fields, state, stopped, hash: hashAfter(server) };
  return reply(200, {
    line: "Changed Sample goal",
    undo_id: UNDO_ID,
    path: GOAL,
    hash: server.goal.hash,
  });
}

export async function serveGoal(goal: Partial<GoalView> = {}): Promise<GoalServer> {
  const server = await startGoalServer({ ...SAMPLE_GOAL, ...goal });
  server.answers["/api/notes"] = () =>
    reply(200, { now: "2026-11-05T09:00:00.000Z", notes: NOTES });
  server.answers[FIELDS_URL] = () => checkHash(server);
  await putNotes(NOTES);
  startRouter();
  return server;
}

export async function openOptions(goal: Partial<GoalView> = {}) {
  const server = await serveGoal(goal);
  const user = userEvent.setup({ delay: null });
  openGoal();
  await openMenu(user);
  return { server, user };
}

type User = ReturnType<typeof userEvent.setup>;

export async function openMenu(user: User, title = SAMPLE_GOAL.title) {
  await waitFor(() => {
    if (screen.queryByRole("dialog")) throw new Error("A sheet is still open");
  });
  await openSheetWith(user, `Options for ${title}`);
}

export function sheet() {
  return within(screen.getByRole("dialog"));
}

export async function tap(user: User, name: string | RegExp) {
  await user.click(await sheet().findByRole("button", { name }));
}

export async function openLinkAgain(user: User) {
  await lastToast();
  clearToasts();
  await openMenu(user);
  await tap(user, "Link to a goal");
  await tap(user, "Blocked by");
}

export function buttonNames() {
  return sheet()
    .getAllByRole("button")
    .map((button) => button.textContent)
    .filter(Boolean);
}

export function sentFields(server: GoalServer) {
  return server
    .sent(FIELDS_URL)
    .map((body) =>
      Object.fromEntries(
        Object.entries(body as object).filter(([key]) => !["path", "base"].includes(key)),
      ),
    );
}

export function fixDate() {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-11-05T12:00:00") });
}
