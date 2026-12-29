import "fake-indexeddb/auto";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { GoalView } from "@shared/todos/index.ts";
import { copy } from "@/content/index.ts";
import { goalValues } from "@/lib/notes/goal-edit.ts";
import { noteEditHref, noteHref } from "@/lib/notes/model.ts";
import { go, stopRouter } from "@/lib/platform/router.ts";
import { readDraft, storeDraft } from "@/lib/storage/drafts.ts";
import { list } from "@/lib/sync/outbox.ts";
import { goalDraftId } from "@/screens/goal/use-goal-save.ts";
import { ScreenHost } from "@/shell/screen-host.tsx";
import { pickRow, titleBox } from "../../edit-sheet-setup.ts";
import { settleSync, tapWhenReady, unlockTestVault } from "../../helpers.ts";
import { typeInto } from "../../live-box.ts";
import { SAMPLE_GOAL } from "../goals/goal-fixture.ts";
import { endGoalTest, GOAL, lastToast } from "./goal-setup.tsx";
import {
  changeElsewhere,
  fixDate,
  openMenu,
  sentFields,
  serveGoal,
  sheet,
  tap,
} from "./options-setup.tsx";

const words = copy.goals;
const CHANGED = {
  title: "Hike the long trail",
  description: "Hike with the club.",
  why: "See the whole coast.",
  when: "2026-12-05",
  areas: ["fitness", "health"],
};

beforeAll(unlockTestVault);
beforeEach(fixDate);
afterEach(async () => {
  await endGoalTest();
  stopRouter();
  vi.useRealTimers();
});

function textBox() {
  return screen.findByRole("textbox", { name: copy.notes.editNote });
}

async function openEdit(goal: Partial<GoalView> = {}) {
  const server = await serveGoal(goal);
  go(noteEditHref(GOAL));
  const view = render(<ScreenHost />);
  await textBox();
  return { server, view, user: userEvent.setup({ delay: null }) };
}

async function sheetGone() {
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
}

async function rename(title: string) {
  const box = await titleBox();
  box.focus();
  box.textContent = title;
  box.blur();
}

async function changeWhy(user: UserEvent, why: string) {
  await user.click(screen.getByRole("button", { name: /Why$/ }));
  const field = await screen.findByRole("textbox", { name: words.why });
  await user.clear(field);
  await user.type(field, why);
  await tap(user, words.whySheet.button);
  await sheetGone();
}

async function changeAll(user: UserEvent) {
  await rename(CHANGED.title);
  typeInto(await textBox(), CHANGED.description);
  await changeWhy(user, CHANGED.why);
  await pickRow(user, /When$/, "In 1 month");
  await tap(user, "Set to Dec 5");
  await sheetGone();
  await pickRow(user, /Linked to$/, "Fitness");
  await tap(user, copy.common.save);
  await sheetGone();
}

describe("the edit page of a goal", () => {
  it("each field goes in one save, and one Undo puts all of them back", async () => {
    const { server, view, user } = await openEdit();
    await changeAll(user);
    view.unmount();
    const shown = await lastToast();
    expect([shown.message, sentFields(server)]).toEqual([
      copy.toast.savedTo(CHANGED.title),
      [CHANGED],
    ]);
    shown.tap(copy.common.undo);
    await waitFor(() => expect(sentFields(server)).toEqual([CHANGED, goalValues(SAMPLE_GOAL)]));
  });

  it("opens from the options of the goal, and Done goes back with nothing sent", async () => {
    const server = await serveGoal();
    go(noteHref(GOAL));
    const user = userEvent.setup({ delay: null });
    render(<ScreenHost />);
    await openMenu(user);
    await tap(user, copy.common.edit);
    expect(await textBox()).toHaveTextContent(SAMPLE_GOAL.description);
    await user.click(screen.getByRole("button", { name: copy.common.done }));
    await waitFor(() => expect(location.pathname + location.search).toBe(noteHref(GOAL)));
    expect(sentFields(server)).toEqual([]);
  });

  it("opens in place of the raw note of a goal", async () => {
    await serveGoal();
    go(`/note/${GOAL}?edit=1`);
    render(<ScreenHost />);
    expect(await textBox()).toHaveTextContent(SAMPLE_GOAL.description);
    expect(location.pathname + location.search).toBe(noteEditHref(GOAL));
  });

  it("a tap on a target edits it", async () => {
    const { server, user } = await openEdit();
    await user.click(screen.getByRole("button", { name: "Edit Second sample target" }));
    await user.type(await sheet().findByRole("textbox", { name: words.target.name }), " today");
    await tapWhenReady(user, copy.common.save);
    await waitFor(() =>
      expect(server.sent("/api/targets")).toEqual([
        { path: GOAL, was: "Second sample target", text: "Second sample target today", rows: [] },
      ]),
    );
  });

  it("a tap on a to-do edits it", async () => {
    const { server, user } = await openEdit();
    await user.click(screen.getByRole("button", { name: "Edit Pack a sample bag" }));
    const dialog = within(await screen.findByRole("dialog"));
    typeInto(
      await dialog.findByRole("textbox", { name: copy.notes.editTitle }),
      "Pack a small bag",
    );
    await tapWhenReady(user, copy.common.save);
    await waitFor(() =>
      expect(server.sent("/api/edit-todo")).toEqual([
        expect.objectContaining({ ref: `${GOAL}::Pack a sample bag`, text: "Pack a small bag" }),
      ]),
    );
  });
});

describe("a goal that changed on the home server while its edit page is open", () => {
  const THEIRS = "Sleep under the stars.";

  it.each([
    { keep: copy.notes.keepYours, why: CHANGED.why },
    { keep: copy.notes.keepServer, why: THEIRS },
  ])("the same field: $keep", async ({ keep, why }) => {
    const { server, view, user } = await openEdit();
    changeElsewhere(server, { why: THEIRS, description: "New words there." });
    await changeWhy(user, CHANGED.why);
    view.unmount();
    expect(await screen.findByText(words.serverHas(`Why “${THEIRS}”`))).toBeVisible();
    await tapWhenReady(user, keep);
    await sheetGone();
    await waitFor(async () => expect(await readDraft(goalDraftId(GOAL))).toBeNull());
    expect(server.goal).toMatchObject({ why, description: "New words there." });
    expect(await list()).toEqual([]);
  });

  it("a different field: the save goes through and keeps both changes", async () => {
    const { server, view } = await openEdit();
    changeElsewhere(server, { why: THEIRS });
    await rename(CHANGED.title);
    view.unmount();
    expect((await lastToast()).message).toBe(copy.toast.savedTo(CHANGED.title));
    expect(server.goal).toMatchObject({ why: THEIRS, title: CHANGED.title });
  });
});

describe("a goal edit with no signal", () => {
  it("waits on this device and sends later", async () => {
    const { server, view } = await openEdit();
    server.offline = true;
    await rename(CHANGED.title);
    view.unmount();
    expect((await lastToast()).message).toBe(copy.common.syncing);
    server.offline = false;
    await settleSync();
    expect(sentFields(server)).toEqual([{ title: CHANGED.title }]);
  });

  it("typed words are there again after a closed app", async () => {
    const seen = goalValues(SAMPLE_GOAL);
    const values = { ...seen, description: "Half a" };
    const server = await serveGoal({ why: "Newer words." });
    await storeDraft(goalDraftId(GOAL), { values, seen, base: SAMPLE_GOAL.hash });
    go(noteEditHref(GOAL));
    const view = render(<ScreenHost />);
    expect(await textBox()).toHaveTextContent("Half a");
    view.unmount();
    await waitFor(() => expect(sentFields(server)).toEqual([{ description: "Half a" }]));
  });

  it("with no copy on this device the page says so", async () => {
    const server = await serveGoal();
    server.offline = true;
    go(noteEditHref(GOAL));
    render(<ScreenHost />);
    expect(await screen.findByText(words.offlineBody)).toBeVisible();
  });
});
