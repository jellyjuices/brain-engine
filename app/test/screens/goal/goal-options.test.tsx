import "fake-indexeddb/auto";
import { screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { GoalView } from "@shared/todos/index.ts";
import { toastSnapshot } from "@/components/toast/toast-store.ts";
import { stopRouter } from "@/lib/platform/router.ts";
import { list } from "@/lib/sync/outbox.ts";
import { settleSync, tapWhenReady, unlockTestVault } from "../../helpers.ts";
import { reply } from "../../shell/shell-setup.tsx";
import { endGoalTest, GOAL, lastToast, UNDO_ID } from "./goal-setup.tsx";
import {
  buttonNames,
  changeElsewhere,
  fixDate,
  openLinkAgain,
  openMenu,
  openOptions,
  sentFields,
  sheet,
  SLEEP,
  tap,
} from "./options-setup.tsx";

const EDIT_ROWS = [
  "Edit the why",
  "Name",
  "Life areas",
  "Add a target",
  "Set a date",
  "Link to a goal",
];
const TIE = { ...SLEEP, kind: "related" } as const;

vi.setConfig({ testTimeout: 20_000, hookTimeout: 20_000 });

beforeAll(unlockTestVault);

beforeEach(fixDate);

afterEach(async () => {
  await endGoalTest();
  stopRouter();
  vi.useRealTimers();
});

describe("the options of a goal", () => {
  it.each<[string, Partial<GoalView>, string[]]>([
    ["an active goal", {}, [...EDIT_ROWS, "Done", "Pause", "Archive", "Delete"]],
    ["a paused goal", { state: "paused", back: "2027-02-01" }, [...EDIT_ROWS, "Archive", "Delete"]],
    ["a done goal", { state: "done", stopped: "2026-10-18" }, [...EDIT_ROWS, "Archive", "Delete"]],
    ["an archived goal", { state: "archived", stopped: "2026-10-18" }, [...EDIT_ROWS, "Delete"]],
    [
      "a goal with a date and no why",
      { state: "archived", why: "", when: "2027-07-01" },
      [
        "Add a why",
        "Name",
        "Life areas",
        "Add a target",
        "Change the date",
        "Link to a goal",
        "Delete",
      ],
    ],
  ])("are the right rows for %s", async (_name, goal, rows) => {
    await openOptions(goal);
    expect(buttonNames()).toEqual(rows);
  });

  it.each([
    ["Edit the why", "Why"],
    ["Name", "Name"],
    ["Add a target", "Name"],
  ])("%s opens its own sheet", async (row, field) => {
    const { user } = await openOptions();
    await tap(user, row);
    expect(await screen.findByRole("textbox", { name: field })).toBeInTheDocument();
  });

  it("a new name goes to the home server", async () => {
    const { server, user } = await openOptions();
    await tap(user, "Name");
    const field = await screen.findByRole("textbox", { name: "Name" });
    await user.clear(field);
    await user.type(field, "Hike the long trail");
    await tapWhenReady(user, "Save");
    await waitFor(() => expect(sentFields(server)).toEqual([{ title: "Hike the long trail" }]));
  });

  it("the back arrow of a step opens the menu again", async () => {
    const { user } = await openOptions();
    await tap(user, "Pause");
    await tap(user, "Back");
    expect(buttonNames()).toContain("Life areas");
  });
});

describe("stopping a goal from its options", () => {
  it.each([
    ["Done", "Done", "done", "Done on Nov 5"],
    ["Archive", "Archived", "archived", "Archived on Nov 5"],
  ])("%s keeps the page and shows the stop words", async (row, message, status, words) => {
    const { server, user } = await openOptions();
    await tap(user, row);
    const shown = await lastToast();
    expect(await screen.findByText(words)).toBeInTheDocument();
    expect([shown.message, shown.detail, shown.actions, sentFields(server)]).toEqual([
      message,
      "Sample goal",
      ["Undo"],
      [{ status }],
    ]);
  });

  it("Pause cannot be saved before a day is picked", async () => {
    const { user } = await openOptions();
    await tap(user, "Pause");
    expect(sheet().getByRole("button", { name: "Pick a day" })).toBeDisabled();
  });

  it("Pause has no day of today, because a goal is back on that day", async () => {
    const { user } = await openOptions();
    await tap(user, "Pause");
    expect(sheet().getByRole("button", { name: /Thursday, November 5, 2026/ })).toBeDisabled();
  });

  it("Pause saves the day, and the page says when the goal is back", async () => {
    const { server, user } = await openOptions();
    await tap(user, "Pause");
    await tap(user, "In 3 months");
    await tap(user, "Pause until Feb 5");
    const shown = await lastToast();
    expect(await screen.findByText("Back on Feb 5")).toBeInTheDocument();
    expect([shown.message, shown.detail, shown.actions, sentFields(server)]).toEqual([
      "Paused until Feb 5",
      "Sample goal",
      ["Undo"],
      [{ status: "paused", back: "2027-02-05" }],
    ]);
  });

  it("Undo after Done sends the undo id", async () => {
    const { server, user } = await openOptions();
    await tap(user, "Done");
    (await lastToast()).tap("Undo");
    await waitFor(() => expect(server.sent("/api/undo")).toEqual([{ id: UNDO_ID }]));
  });

  it("Delete asks first, then opens the Goals page", async () => {
    const { server, user } = await openOptions();
    server.answers[`/api/notes/${GOAL}`] = () => reply(200, { undo_id: UNDO_ID });
    await tap(user, "Delete");
    await screen.findByRole("dialog", { name: "Delete Sample goal?" });
    await tapWhenReady(user, "Delete");
    await waitFor(() => expect(location.pathname).toBe("/goals"));
    const shown = await lastToast();
    expect([shown.message, shown.actions]).toEqual(["Deleted Sample goal", ["Undo"]]);
  });

  it("Cancel in the delete sheet keeps the goal page open", async () => {
    const { server, user } = await openOptions();
    await tap(user, "Delete");
    await screen.findByRole("dialog", { name: "Delete Sample goal?" });
    await tapWhenReady(user, "Cancel");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect([location.pathname, server.sent(`/api/notes/${GOAL}`)]).toEqual([`/goal/${GOAL}`, []]);
  });
});

describe("the date of a goal", () => {
  it("is set to a day of the calendar", async () => {
    const { server, user } = await openOptions();
    await tap(user, "Set a date");
    await tap(user, /Friday, November 20, 2026/);
    await tap(user, "Set to Nov 20");
    const shown = await lastToast();
    expect(await screen.findByText("By Nov 20")).toBeInTheDocument();
    expect([shown.message, shown.detail, shown.actions, sentFields(server)]).toEqual([
      "Set to Nov 20",
      "Sample goal",
      ["Undo"],
      [{ when: "2026-11-20" }],
    ]);
  });

  it("starts from the day it has when it is changed", async () => {
    const { server, user } = await openOptions({ when: "2027-01-15" });
    await tap(user, "Change the date");
    expect(sheet().getByRole("button", { name: "Set to Jan 15" })).toBeEnabled();
    await tap(user, "In 6 months");
    await tap(user, "Set to May 5");
    await waitFor(() => expect(sentFields(server)).toEqual([{ when: "2027-05-05" }]));
  });

  it("starts with no day when the goal has a date in words", async () => {
    const { user } = await openOptions({ when: "in the summer" });
    await tap(user, "Change the date");
    expect(sheet().getByRole("button", { name: "Pick a day" })).toBeDisabled();
  });
});

describe("a link to another goal", () => {
  async function openLink(goal: Partial<GoalView> = {}) {
    const opened = await openOptions(goal);
    await tap(opened.user, "Link to a goal");
    return opened;
  }

  function goalRows() {
    return within(sheet().getByRole("list"))
      .getAllByRole("button")
      .map((button) => [button.textContent, button.getAttribute("aria-pressed")]);
  }

  it("lists the other goals, stopped ones too, and no deleted one", async () => {
    await openLink();
    expect(goalRows()).toEqual([
      ["Cook more", "false"],
      ["Sleep well", "false"],
    ]);
  });

  it.each([
    ["Related to", "related"],
    ["Blocked by", "blockedBy"],
    ["Blocking", "blocking"],
  ])("is saved as %s", async (word, kind) => {
    const { server, user } = await openLink();
    await tap(user, word);
    await tap(user, "Sleep well");
    const shown = await lastToast();
    expect([shown.message, shown.detail, shown.actions, server.sent("/api/goal-ties")]).toEqual([
      word,
      "Sleep well",
      ["Undo"],
      [{ path: GOAL, to: SLEEP.path, kind }],
    ]);
  });

  it("shows as ticked under its own word only", async () => {
    const { user } = await openLink({ ties: [TIE] });
    expect(goalRows()).toContainEqual(["Sleep well", "true"]);
    await tap(user, "Blocking");
    expect(goalRows()).toEqual([["Cook more", "false"]]);
  });

  it("a tap on a ticked goal takes the link off", async () => {
    const { server, user } = await openLink({ ties: [TIE] });
    await tap(user, "Sleep well");
    const shown = await lastToast();
    expect([shown.message, shown.detail, shown.actions, server.sent("/api/goal-ties")]).toEqual([
      "Deleted",
      "Sleep well",
      ["Undo"],
      [{ path: GOAL, to: SLEEP.path, kind: "none" }],
    ]);
  });

  it("changes to another word offline, and both changes go out in order", async () => {
    const { server, user } = await openLink({ ties: [TIE] });
    server.offline = true;
    await tap(user, "Sleep well");
    await openLinkAgain(user);
    await tap(user, "Sleep well");
    await openLinkAgain(user);
    expect(goalRows()).toContainEqual(["Sleep well", "true"]);
    server.offline = false;
    await settleSync();
    expect(server.sent("/api/goal-ties")).toEqual([
      { path: GOAL, to: SLEEP.path, kind: "none" },
      { path: GOAL, to: SLEEP.path, kind: "blockedBy" },
    ]);
  });
});

describe("the life areas of a goal", () => {
  it.each([
    ["one more", "Fitness", ["fitness", "health"]],
    ["none", "Health", []],
  ])("are saved with %s", async (_name, area, areas) => {
    const { server, user } = await openOptions();
    await tap(user, "Life areas");
    await tap(user, area);
    await tap(user, "Save");
    const shown = await lastToast();
    expect([shown.message, shown.actions, sentFields(server)]).toEqual([
      "Changed Life areas of Sample goal",
      ["Undo"],
      [{ areas }],
    ]);
  });

  it.each([
    ["each area has a note", ["health"]],
    ["one area has no note", ["health", "music"]],
  ])("send nothing when no tick changed and %s", async (_name, areas) => {
    const { server, user } = await openOptions({ areas });
    await tap(user, "Life areas");
    await tap(user, "Save");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect([sentFields(server), toastSnapshot()]).toEqual([[], []]);
  });
});

describe("two changes in a row", () => {
  async function setDate(user: Awaited<ReturnType<typeof openOptions>>["user"]) {
    await openMenu(user);
    await tap(user, "Set a date");
    await tap(user, "In 1 month");
    await tap(user, "Set to Dec 5");
  }

  it("both save when the page has not loaded again after the first", async () => {
    const { server, user } = await openOptions();
    server.answers["/api/notes"] = () => reply(500, { error: "Busy" });
    await tap(user, "Archive");
    await screen.findByText("Archived on Nov 5");
    await setDate(user);
    await waitFor(() =>
      expect(server.goal).toMatchObject({ state: "archived", when: "2026-12-05" }),
    );
    expect(await list()).toEqual([]);
  });

  it("show at once offline, and both save when the device is online again", async () => {
    const { server, user } = await openOptions();
    server.offline = true;
    await tap(user, "Pause");
    await tap(user, "In 3 months");
    await tap(user, "Pause until Feb 5");
    expect(await screen.findByText("Back on Feb 5")).toBeInTheDocument();
    await setDate(user);
    await waitFor(async () => expect(await list()).toHaveLength(2));
    server.offline = false;
    await settleSync();
    expect([server.goal, await list()]).toEqual([
      expect.objectContaining({ state: "paused", back: "2027-02-05", when: "2026-12-05" }),
      [],
    ]);
  });

  it("a change to another field elsewhere does not stop the save", async () => {
    const { server, user } = await openOptions();
    changeElsewhere(server, { why: "See the whole coast." });
    await tap(user, "Archive");
    await waitFor(() =>
      expect(server.goal).toMatchObject({ state: "archived", why: "See the whole coast." }),
    );
  });

  it("a change to the same field elsewhere is kept, and the owner is told", async () => {
    const { server, user } = await openOptions();
    changeElsewhere(server, { state: "done" });
    await tap(user, "Archive");
    const shown = await lastToast();
    expect([shown.message, server.goal.state]).toEqual([
      "This goal changed since you read it.",
      "done",
    ]);
  });
});
