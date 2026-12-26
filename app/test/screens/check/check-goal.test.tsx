import "fake-indexeddb/auto";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts } from "@/components/toast/toast-store.ts";
import { CheckScreen } from "@/screens/check/check.tsx";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { resetGroups } from "@/lib/sync/groups.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { copy } from "@/content/index.ts";
import { note, unlockTestVault } from "../../helpers.ts";
import {
  groupsServer,
  journal,
  money,
  park,
  sam,
  splitGroup,
  SPLIT_ID,
  TODO_ID,
} from "../../found-helpers.ts";
import { closeSheets } from "../../close-sheets.ts";

const TODO = "Ask Sam for the trail map";

function goal(slug: string, title: string, status = "active") {
  return note(`goals/${slug}.md`, "# Targets\n", {
    type: "Goal",
    title,
    meta: { type: "Goal", title, status },
  });
}

const hike = goal("hike-the-long-trail", "Hike the long trail");
const race = goal("run-a-race", "Run a race");

function aimed(toward = hike.path) {
  const group = splitGroup();
  const items = group.items!.map((i) =>
    i.id === TODO_ID ? { ...i, toward, goal: "Hike the long trail" } : i,
  );
  return { ...group, items };
}

beforeAll(async () => {
  await unlockTestVault();
  registerWrites();
});

beforeEach(async () => {
  localStorage.clear();
  resetGroups();
  clearToasts();
  await clearStore();
  await putNotes([journal(), sam, park, money, hike, race]);
});

afterEach(async () => {
  cleanup();
  await closeSheets();
  vi.stubGlobal("fetch", () => Promise.reject(new TypeError("offline")));
});

async function open(toward?: string) {
  const server = groupsServer({ helper: "on", groups: [aimed(toward)] });
  server.on("/api/groups/keep", () => Response.json({ group: SPLIT_ID, kept: 2, goal_ideas: [] }));
  history.replaceState(null, "", `/check/${SPLIT_ID}`);
  render(<CheckScreen />);
  await screen.findByText(/^Found in/);
  return { server, user: userEvent.setup() };
}

function todoRow() {
  return within(screen.getByRole("button", { name: TODO }).closest("li")!);
}

async function pickGoal(user: ReturnType<typeof userEvent.setup>, name: RegExp) {
  await user.click(screen.getByRole("button", { name: TODO }));
  const sheet = await screen.findByRole("dialog");
  await user.click(within(sheet).getByRole("button", { name: /Hike the long trail/ }));
  await user.click(within(sheet).getByRole("button", { name }));
}

async function add(
  server: ReturnType<typeof groupsServer>,
  user: ReturnType<typeof userEvent.setup>,
) {
  await user.click(screen.getByRole("button", { name: /^Add 2 / }));
  await waitFor(() => expect(server.sent("/api/groups/keep")).toHaveLength(1));
  return server.sent("/api/groups/keep")[0] as { toward?: Record<string, string> };
}

describe("a to-do with a goal on the check screen", () => {
  it("shows the goal next to the subject, and sends no change", async () => {
    const { server, user } = await open();

    expect(todoRow().getByText("Hike the long trail")).toBeTruthy();
    expect((await add(server, user)).toward).toBeUndefined();
  });

  it("takes the goal off before the save", async () => {
    const { server, user } = await open();

    await pickGoal(user, new RegExp(copy.found.noGoal));

    await waitFor(() => expect(todoRow().queryByText("Hike the long trail")).toBeNull());
    expect((await add(server, user)).toward).toEqual({ [TODO_ID]: "" });
  });

  it("picks another active goal", async () => {
    const { server, user } = await open();

    await pickGoal(user, /Run a race/);

    await waitFor(() => expect(todoRow().getByText("Run a race")).toBeTruthy());
    expect((await add(server, user)).toward).toEqual({ [TODO_ID]: race.path });
  });

  it.each([
    ["deleted", "goals/gone.md", []],
    ["paused", "goals/on-hold.md", [goal("on-hold", "On hold", "paused")]],
  ])("shows no goal for one %s since the helper's answer", async (_how, path, extra) => {
    await putNotes(extra);
    const { server, user } = await open(path);

    await waitFor(() => expect(todoRow().queryByText("Hike the long trail")).toBeNull());
    expect((await add(server, user)).toward).toEqual({ [TODO_ID]: "" });
  });
});
