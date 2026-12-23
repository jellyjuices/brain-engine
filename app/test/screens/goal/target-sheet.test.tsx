import "fake-indexeddb/auto";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { toastSnapshot } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { list } from "@/lib/sync/outbox.ts";
import { tapWhenReady, unlockTestVault } from "../../helpers.ts";
import { reply } from "../../shell/shell-setup.tsx";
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
} from "./goal-setup.tsx";

const words = copy.goals.target;

beforeAll(unlockTestVault);

afterEach(endGoalTest);

async function openForm(button: string) {
  const server = await startGoalServer(SQUAT_GOAL);
  const user = userEvent.setup({ delay: null });
  openGoal();
  await openSheetWith(user, button);
  return { server, user };
}

function fields() {
  return screen.getAllByRole("textbox").map((field) => (field as HTMLInputElement).value);
}

function save(user: ReturnType<typeof userEvent.setup>) {
  return user.click(screen.getByRole("button", { name: copy.common.save }));
}

describe("a new target", () => {
  it("Enter makes and focuses the next row, and Save sends the name with its rows", async () => {
    const { server, user } = await openForm(copy.goals.addTarget);
    await user.type(screen.getByRole("textbox", { name: words.name }), "Bench{Enter}");
    await user.keyboard("225 lb × 5{Enter}");
    await user.keyboard("235 lb × 5{Enter}");
    await save(user);
    expect([await lastToast(), server.sent("/api/targets")]).toEqual([
      expect.objectContaining({
        message: "Added",
        detail: "Bench · 225 lb × 5",
        actions: ["Undo"],
      }),
      [{ path: GOAL, text: "Bench", rows: [{ text: "225 lb × 5" }, { text: "235 lb × 5" }] }],
    ]);
  });

  it("cannot be saved with no name, and has no Delete", async () => {
    await openForm(copy.goals.addTarget);
    expect([
      screen.getByRole("button", { name: copy.common.save }).hasAttribute("disabled"),
      screen.queryByRole("button", { name: words.delete }),
    ]).toEqual([true, null]);
  });
});

describe("a change to a target", () => {
  it("shows the name and the open rows, not the ticked ones", async () => {
    await openForm("Squat");
    expect(fields()).toEqual(["Squat", "285 lb × 8", "295 lb × 8"]);
  });

  it("the focus goes to the next X, then to Add a row, when a row goes away", async () => {
    const { user } = await openForm("Squat");
    await user.click(screen.getByRole("button", { name: words.removeRow(1) }));
    expect(screen.getByRole("button", { name: words.removeRow(1) })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("button", { name: words.addRow })).toHaveFocus();
  });

  it("sends the old words, takes a row out with its X and adds one with Add a row", async () => {
    const { server, user } = await openForm("Squat");
    await user.click(screen.getByRole("button", { name: words.removeRow(1) }));
    await user.click(screen.getByRole("button", { name: words.addRow }));
    await user.keyboard("315 lb × 1");
    await save(user);
    expect([(await lastToast()).message, server.sent("/api/targets")]).toEqual([
      "Changed",
      [
        {
          path: GOAL,
          text: "Squat",
          was: "Squat",
          rows: [{ text: "295 lb × 8", was: "295 lb × 8" }, { text: "315 lb × 1" }],
        },
      ],
    ]);
  });

  it("Save with nothing changed sends nothing", async () => {
    const { server, user } = await openForm("Squat");
    await save(user);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect([server.sent("/api/targets"), toastSnapshot()]).toEqual([[], []]);
  });

  it("Delete takes the target away and offers Undo", async () => {
    const { server, user } = await openForm("Squat");
    await user.click(screen.getByRole("button", { name: words.delete }));
    expect([await lastToast(), server.sent("/api/targets")]).toEqual([
      expect.objectContaining({ message: "Deleted", detail: "Squat", actions: ["Undo"] }),
      [{ path: GOAL, was: "Squat", remove: true }],
    ]);
  });

  it("asks before typed rows are lost, and Keep editing brings them back", async () => {
    const { user } = await openForm("Squat");
    await user.click(screen.getByRole("button", { name: words.addRow }));
    await user.keyboard("315 lb × 1{Escape}");
    await tapWhenReady(user, copy.goals.fields.keepEditing);
    await screen.findByRole("textbox", { name: words.name });
    expect(fields()).toEqual(["Squat", "285 lb × 8", "295 lb × 8", "315 lb × 1"]);
  });

  it("shows at once while offline", async () => {
    const { server, user } = await openForm("Squat");
    server.offline = true;
    await user.type(screen.getByRole("textbox", { name: words.name }), " low bar");
    await save(user);
    expect(await screen.findByRole("button", { name: "Squat low bar" })).toBeInTheDocument();
  });
});

describe("a target that changed on the home server while the form is open", () => {
  it.each([
    [409, "This goal changed since you read it."],
    [400, 'No target matches "Squat".'],
  ])("a %i gives a plain message and keeps the typed words", async (status, error) => {
    const { server, user } = await openForm("Squat");
    server.goal = { ...SQUAT_GOAL, targets: [target("Back squat", [row("285 lb × 8")])] };
    server.answers["/api/targets"] = () => reply(status, { error });
    await user.click(screen.getByRole("button", { name: words.addRow }));
    await user.keyboard("315 lb × 1");
    await save(user);
    const { message } = await lastToast();
    await screen.findByRole("dialog", { name: copy.goals.addTarget });
    expect([message, fields(), await list()]).toEqual([
      copy.goals.changedElsewhere,
      ["Squat", "285 lb × 8", "295 lb × 8", "315 lb × 1"],
      [],
    ]);
  });

  it("the next Save works, with the row that was ticked elsewhere left out", async () => {
    const { server, user } = await openForm("Squat");
    const now = [row("285 lb × 8", true), row("295 lb × 8")];
    server.goal = { ...SQUAT_GOAL, targets: [target("Squat", now)] };
    server.answers["/api/targets"] = () =>
      reply(400, { error: 'No open row matches "285 lb × 8" in "Squat".' });
    await user.type(screen.getByRole("textbox", { name: words.name }), " low bar");
    await save(user);
    await vi.waitFor(() => expect(fields()).toEqual(["Squat low bar", "295 lb × 8"]));
    delete server.answers["/api/targets"];
    await tapWhenReady(user, copy.common.save);
    await vi.waitFor(() =>
      expect(server.sent("/api/targets").at(-1)).toEqual({
        path: GOAL,
        text: "Squat low bar",
        was: "Squat",
        rows: [{ text: "295 lb × 8", was: "295 lb × 8" }],
      }),
    );
  });
});
