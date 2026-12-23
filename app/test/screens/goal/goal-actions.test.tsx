import "fake-indexeddb/auto";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { copy } from "@/content/index.ts";
import { list } from "@/lib/sync/outbox.ts";
import { unlockTestVault } from "../../helpers.ts";
import { reply } from "../../shell/shell-setup.tsx";
import { SAMPLE_GOAL } from "../goals/goal-fixture.ts";
import {
  endGoalTest,
  GOAL,
  lastToast,
  openGoal,
  openSheetWith,
  row,
  SQUAT_GOAL,
  startGoalServer,
  target,
  UNDO_ID,
  type GoalServer,
} from "./goal-setup.tsx";

const words = copy.goals;
const ROW = "285 lb × 8";
const SHIRT = "Wear the green linen shirt";

beforeAll(unlockTestVault);

afterEach(endGoalTest);

async function open(goal: GoalServer["goal"]) {
  const server = await startGoalServer(goal);
  const page = openGoal();
  await screen.findByRole("heading", { level: 1 });
  return { server, page, user: userEvent.setup({ delay: null }) };
}

function box(name: string) {
  return screen.queryByRole("checkbox", { name });
}

describe("a tick on a target", () => {
  it("sends the row, and the toast names it in the colours of the goal with Undo", async () => {
    const { server, user } = await open(SQUAT_GOAL);
    await user.click(box(ROW)!);
    expect([await lastToast(), server.sent("/api/cross-off")]).toEqual([
      expect.objectContaining({
        message: "Done",
        detail: "Squat: 285 lb × 8",
        areas: ["fitness"],
        actions: ["Undo"],
      }),
      [{ path: GOAL, text: "Squat", row: ROW }],
    ]);
  });

  it("with no rows sends the target alone, in the general colour when it has no life area", async () => {
    const { server, user } = await open({ ...SQUAT_GOAL, areas: [] });
    await user.click(box(SHIRT)!);
    expect([await lastToast(), server.sent("/api/cross-off")]).toEqual([
      expect.objectContaining({ detail: SHIRT, areas: ["general"] }),
      [{ path: GOAL, text: SHIRT }],
    ]);
  });

  it("Undo brings the row back", async () => {
    const { server, user } = await open(SQUAT_GOAL);
    await user.click(box(ROW)!);
    const shown = await lastToast();
    shown.tap("Undo");
    await vi.waitFor(() => expect(server.sent("/api/undo")).toEqual([{ id: UNDO_ID }]));
    expect(await screen.findByRole("checkbox", { name: ROW })).toBeInTheDocument();
  });

  it("that the server refuses shows a plain message, and the row comes back", async () => {
    const { server, user } = await open(SQUAT_GOAL);
    server.answers["/api/cross-off"] = () =>
      reply(400, { error: `No open row matches "${ROW}" in "Squat".` });
    await user.click(box(ROW)!);
    expect((await lastToast()).message).toBe(words.changedElsewhere);
    expect(await screen.findByRole("checkbox", { name: ROW })).toBeInTheDocument();
  });
});

describe("a tick while offline", () => {
  async function tickOffline() {
    const opened = await open(SQUAT_GOAL);
    opened.server.offline = true;
    await opened.user.click(box(ROW)!);
    await waitFor(() => expect(box(ROW)).toBeNull());
    return opened;
  }

  it("shows at once, waits in the queue and offers Undo", async () => {
    await tickOffline();
    const shown = await lastToast();
    expect([(await list()).map((item) => item.payload), shown.actions]).toEqual([
      [{ path: GOAL, text: "Squat", row: ROW }],
      ["Undo"],
    ]);
  });

  it("Undo brings the row back and empties the queue", async () => {
    await tickOffline();
    (await lastToast()).tap("Undo");
    expect(await screen.findByRole("checkbox", { name: ROW })).toBeInTheDocument();
    expect(await list()).toEqual([]);
  });

  it("the row does not come back when the page opens again from the kept copy", async () => {
    const { page } = await tickOffline();
    page.unmount();
    openGoal();
    await screen.findByRole("checkbox", { name: "295 lb × 8" });
    await waitFor(() => expect(box(ROW)).toBeNull());
  });
});

describe("a to-do on the goal page", () => {
  it("ticks at once on the home server", async () => {
    const { server, user } = await open(SAMPLE_GOAL);
    await user.click(box("Pack a sample bag")!);
    await vi.waitFor(() =>
      expect(server.sent("/api/done")).toEqual([{ ref: `${GOAL}::Pack a sample bag` }]),
    );
  });

  it("opens the menu of every other to-do on a tap", async () => {
    const { user } = await open(SAMPLE_GOAL);
    await openSheetWith(user, "Pack a sample bag");
    expect(screen.getByRole("dialog")).toHaveTextContent("Pack a sample bag");
  });

  it("a new one is added with one field, and shows before the next load", async () => {
    const { server, user } = await open(SAMPLE_GOAL);
    server.offline = true;
    await openSheetWith(user, words.todoSheet.title);
    await user.type(screen.getByRole("textbox", { name: "To-do" }), "Buy a lifting belt{Enter}");
    const more = screen.getByRole("region", { name: words.moreTodos, hidden: true });
    await waitFor(() => expect(within(more).getByText("Buy a lifting belt")).toBeInTheDocument());
    expect((await list()).map((item) => [item.kind, item.payload])).toEqual([
      ["goal-todo", { text: "Buy a lifting belt", into: GOAL }],
    ]);
  });

  it("a new one says Added when the home server has it", async () => {
    const { server, user } = await open(SAMPLE_GOAL);
    await openSheetWith(user, words.todoSheet.title);
    await user.type(screen.getByRole("textbox", { name: "To-do" }), "Buy a lifting belt");
    await user.click(screen.getByRole("button", { name: words.todoSheet.button }));
    expect([(await lastToast()).message, server.sent("/api/add")]).toEqual([
      "Added",
      [expect.objectContaining({ text: "Buy a lifting belt", into: GOAL, kind: "todo" })],
    ]);
  });
});

describe("a stopped goal", () => {
  it("says when it is back, and Bring back makes it active", async () => {
    const { server, user } = await open({
      ...SQUAT_GOAL,
      targets: [target("Squat", [row(ROW)])],
      state: "paused",
      back: "in spring",
    });
    expect([
      screen.getByText("Paused").tagName,
      screen.queryByRole("region", { name: words.nextTodo }),
    ]).toEqual(["P", null]);
    await user.click(screen.getByRole("button", { name: words.bringBack }));
    expect([(await lastToast()).message, server.sent("/api/goal-fields")]).toEqual([
      "Sample goal is active",
      [{ path: GOAL, base: SAMPLE_GOAL.hash, status: "active" }],
    ]);
  });
});
