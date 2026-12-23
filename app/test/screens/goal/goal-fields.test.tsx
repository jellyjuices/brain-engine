import "fake-indexeddb/auto";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { toastSnapshot } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { tapWhenReady, unlockTestVault } from "../../helpers.ts";
import { reply } from "../../shell/shell-setup.tsx";
import { BARE_GOAL, SAMPLE_GOAL } from "../goals/goal-fixture.ts";
import {
  endGoalTest,
  GOAL,
  lastToast,
  openGoal,
  openSheetWith,
  startGoalServer,
  UNDO_ID,
  type GoalServer,
} from "./goal-setup.tsx";

const words = copy.goals;

beforeAll(unlockTestVault);

afterEach(endGoalTest);

async function openWhy(goal: GoalServer["goal"] = SAMPLE_GOAL, button = SAMPLE_GOAL.why) {
  const server = await startGoalServer(goal);
  const user = userEvent.setup({ delay: null });
  openGoal();
  await openSheetWith(user, button);
  return { server, user, field: screen.getByRole("textbox", { name: words.why }) };
}

describe("the why of a goal", () => {
  it("saves the new words, names the goal in the toast and offers Undo", async () => {
    const { server, user, field } = await openWhy();
    await user.clear(field);
    await user.type(field, "Stay strong for the long hikes.");
    await user.click(screen.getByRole("button", { name: words.whySheet.button }));
    const shown = await lastToast();
    shown.tap("Undo");
    await vi.waitFor(() => expect(server.sent("/api/undo")).toEqual([{ id: UNDO_ID }]));
    expect([server.sent("/api/goal-fields"), shown.message]).toEqual([
      [{ path: GOAL, base: SAMPLE_GOAL.hash, why: "Stay strong for the long hikes." }],
      words.fields.saved(words.why, "Sample goal"),
    ]);
  });

  it("cannot be saved empty", async () => {
    const { user, field } = await openWhy();
    await user.clear(field);
    expect(screen.getByRole("button", { name: words.whySheet.button })).toBeDisabled();
  });

  it("starts from the first row of a new goal", async () => {
    const { server, user, field } = await openWhy(BARE_GOAL, words.addWhy);
    await user.type(field, "Keep up with my kids.");
    await user.click(screen.getByRole("button", { name: words.whySheet.button }));
    await vi.waitFor(() =>
      expect(server.sent("/api/goal-fields")).toEqual([
        { path: GOAL, base: BARE_GOAL.hash, why: "Keep up with my kids." },
      ]),
    );
  });

  it("with typed words asks before it closes, and Keep editing brings the words back", async () => {
    const { server, user, field } = await openWhy();
    await user.type(field, " Always.");
    await user.keyboard("{Escape}");
    await tapWhenReady(user, words.fields.keepEditing);
    expect(await screen.findByRole("textbox", { name: words.why })).toHaveValue(
      "Feel strong on hikes. Always.",
    );
    await user.keyboard("{Escape}");
    await tapWhenReady(user, words.fields.leave);
    expect(server.sent("/api/goal-fields")).toEqual([]);
  });

  it("with the same words sends nothing and shows no toast", async () => {
    const { server, user } = await openWhy();
    await user.click(screen.getByRole("button", { name: words.whySheet.button }));
    await vi.waitFor(() => expect(screen.queryByRole("textbox")).toBeNull());
    expect([server.sent("/api/goal-fields"), toastSnapshot()]).toEqual([[], []]);
  });

  it("is refused in plain words when the goal changed elsewhere", async () => {
    const { server, user, field } = await openWhy();
    server.answers["/api/goal-fields"] = () =>
      reply(409, { error: "This goal changed since you read it." });
    await user.type(field, " Often.");
    await user.click(screen.getByRole("button", { name: words.whySheet.button }));
    const shown = await lastToast();
    expect([shown.message, shown.actions]).toEqual(["This goal changed since you read it.", []]);
  });
});

describe("the old free text on the Linked tab", () => {
  it("the notes can be cleared", async () => {
    const server = await startGoalServer(SAMPLE_GOAL);
    const user = userEvent.setup({ delay: null });
    openGoal();
    await user.click(await screen.findByRole("tab", { name: "Linked" }));
    await openSheetWith(user, SAMPLE_GOAL.notes);
    await user.clear(screen.getByRole("textbox", { name: copy.notes.notes }));
    await user.click(screen.getByRole("button", { name: copy.common.save }));
    await vi.waitFor(() =>
      expect(server.sent("/api/goal-fields")).toEqual([
        { path: GOAL, base: SAMPLE_GOAL.hash, notes: "" },
      ]),
    );
  });

  it.each([
    ["the About text", words.about, "description", SAMPLE_GOAL.description],
    ["the notes", copy.notes.notes, "notes", SAMPLE_GOAL.notes],
  ])("a tap on %s edits it", async (_name, label, field, text) => {
    const server = await startGoalServer(SAMPLE_GOAL);
    const user = userEvent.setup({ delay: null });
    openGoal();
    await user.click(await screen.findByRole("tab", { name: "Linked" }));
    await openSheetWith(user, text);
    const dialog = within(screen.getByRole("dialog"));
    await user.type(dialog.getByRole("textbox", { name: label }), " Often.");
    await user.click(dialog.getByRole("button", { name: copy.common.save }));
    await vi.waitFor(() =>
      expect(server.sent("/api/goal-fields")).toEqual([
        { path: GOAL, base: SAMPLE_GOAL.hash, [field]: `${text} Often.` },
      ]),
    );
  });
});
