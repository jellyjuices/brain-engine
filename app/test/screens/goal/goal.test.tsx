import "fake-indexeddb/auto";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { GoalView } from "@shared/todos/index.ts";
import { META } from "@/lib/storage/keys.ts";
import { getMeta, setMeta } from "@/lib/storage/store.ts";
import { copy } from "@/content/index.ts";
import { endScreenTest, unlockTestVault } from "../../helpers.ts";
import { BARE_GOAL, SAMPLE_GOAL } from "../goals/goal-fixture.ts";
import { GOAL, openGoal, SQUAT_GOAL, startGoalServer, target } from "./goal-setup.tsx";

const words = copy.goals;

beforeAll(unlockTestVault);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-11-05T12:00:00") });
});

afterEach(async () => {
  await endScreenTest();
  vi.useRealTimers();
});

async function open(goal: GoalView) {
  const server = await startGoalServer(goal);
  openGoal();
  await screen.findByRole("heading", { level: 1, name: goal.title });
  return server;
}

function headings() {
  return screen.queryAllByRole("heading", { level: 2 }).map((heading) => heading.textContent);
}

function tabs() {
  return screen.queryAllByRole("tab").map((tab) => tab.textContent);
}

function boxesIn(section: string) {
  return within(screen.getByRole("region", { name: section }))
    .getAllByRole("checkbox")
    .map((box) => box.getAttribute("aria-label"));
}

describe("goal page header", () => {
  it.each([
    ["a date", "2027-07-01", "By Jul 1"],
    ["a when in words", "in the summer", "in the summer"],
  ])("shows %s above the name", async (_name, when, kicker) => {
    await open({ ...SAMPLE_GOAL, when });
    const header = screen.getByRole("heading", { level: 1 }).closest("header")!;
    expect(within(header).getByText(kicker)).toBeInTheDocument();
  });

  it("keeps the pencil, and has no life areas and no name to type into", async () => {
    await open(SAMPLE_GOAL);
    const header = screen.getByRole("heading", { level: 1 }).closest("header")!;
    expect([
      within(header)
        .getAllByRole("button")
        .map((button) => button.getAttribute("aria-label")),
      within(header).queryByRole("textbox"),
    ]).toEqual([[copy.common.back, words.edit("Sample goal")], null]);
  });
});

describe("goal page, Now tab", () => {
  it("has the next to-do, the targets and more to-dos, in that order", async () => {
    await open(SAMPLE_GOAL);
    expect([tabs(), headings(), boxesIn(words.nextTodo), boxesIn(words.moreTodos)]).toEqual([
      ["Now", "Linked", "History"],
      [words.nextTodo, words.targets, words.moreTodos],
      ["Book a sample visit"],
      ["Pack a sample bag"],
    ]);
  });

  it("has no percent, no progress bar and no subgoals", async () => {
    await open(SAMPLE_GOAL);
    expect([
      screen.queryByRole("progressbar"),
      screen.queryByText(/%/),
      screen.queryByText("Run more"),
    ]).toEqual([null, null, null]);
  });

  it("a target with open rows has a circle for each open row and none of its own", async () => {
    await open(SQUAT_GOAL);
    expect(boxesIn(words.targets)).toEqual([
      "285 lb × 8",
      "295 lb × 8",
      "Wear the green linen shirt",
    ]);
  });

  it("a target with all its rows ticked shows its own circle", async () => {
    const rows = [{ text: "275 lb × 8", done: true, doneAt: "2026-10-18" }];
    await open({ ...SQUAT_GOAL, targets: [target("Squat", rows)] });
    expect(boxesIn(words.targets)).toEqual(["Squat"]);
  });

  it("a very long target name shows in full", async () => {
    const name = "Squat with a full pause at the bottom ".repeat(8).trim();
    await open({ ...SQUAT_GOAL, targets: [target(name)] });
    expect(screen.getByRole("button", { name })).toHaveTextContent(name);
  });

  it("a ticked to-do stays in the list, ticked", async () => {
    const [visit, bag] = SAMPLE_GOAL.toward;
    await open({ ...SAMPLE_GOAL, toward: [visit!, { ...bag!, done: true }] });
    expect(screen.getByRole("checkbox", { name: "Pack a sample bag" })).toBeChecked();
  });

  it("a to-do has the swipes of every other to-do", async () => {
    await open(SAMPLE_GOAL);
    const next = screen.getByRole("region", { name: words.nextTodo });
    expect(
      [copy.todo.swipeDoNow, copy.todo.archive].map(
        (name) => within(next).getByRole("button", { name }).textContent,
      ),
    ).toEqual(["Today", "Delete"]);
  });

  it("with no open target, Add a target is last", async () => {
    await open({ ...SAMPLE_GOAL, targets: [] });
    const panel = screen.getByRole("tabpanel");
    expect([headings(), within(panel).getAllByRole("button").at(-1)?.textContent]).toEqual([
      [words.nextTodo, words.moreTodos],
      words.addTarget,
    ]);
  });

  it("with no why, it offers Add a why", async () => {
    await open({ ...SAMPLE_GOAL, why: "" });
    expect(screen.getByRole("button", { name: words.addWhy })).toBeInTheDocument();
  });
});

describe("a new goal", () => {
  it("shows three rows to start with, and no tabs", async () => {
    await open(BARE_GOAL);
    expect([
      screen.getAllByRole("listitem").map((item) => item.textContent),
      tabs(),
      headings(),
    ]).toEqual([["Add a why", "Add a target", "Add a to-do"], [], []]);
  });

  it("keeps its tabs when it has a history", async () => {
    await open({ ...BARE_GOAL, history: SAMPLE_GOAL.history });
    expect(tabs()).toEqual(["Now", "Linked", "History"]);
  });

  it("shows no rows when it is stopped", async () => {
    await open({ ...BARE_GOAL, state: "archived", stopped: "2026-11-01" });
    expect([screen.queryAllByRole("listitem"), screen.getByText("Archived on Nov 1")]).toEqual([
      [],
      expect.any(HTMLElement),
    ]);
  });
});

describe("goal page, Linked and History tabs", () => {
  it.each([
    [words.decisions, "Sample decision?"],
    [words.projects, "Sample project"],
    [words.people, "coach"],
    [words.groups, "Sample club"],
    [words.topics, "Sample topic"],
    [copy.notes.related, "Sample walk"],
    [words.about, "Hike a whole sample trail."],
    [copy.notes.notes, "Felt good on the sample hill."],
  ])("Linked shows %s", async (section, text) => {
    await open(SAMPLE_GOAL);
    await userEvent.setup({ delay: null }).click(screen.getByRole("tab", { name: "Linked" }));
    const part = await screen.findByRole("region", { name: section });
    expect(within(part).getByText(text, { exact: false })).toBeInTheDocument();
  });

  it("History shows the wins, also one with no date, and adds no step to Back", async () => {
    const undated = { text: "Walk 5 km", kind: "target" as const, path: GOAL, goal: GOAL };
    await open({
      ...SAMPLE_GOAL,
      wins: [...SAMPLE_GOAL.wins, undated],
      history: [...SAMPLE_GOAL.history, { date: "", text: "Walk 5 km", kind: "target" }],
    });
    const steps = history.length;
    await userEvent.setup({ delay: null }).click(screen.getByRole("tab", { name: "History" }));
    const wins = await screen.findByRole("region", { name: words.wins });
    expect([
      within(wins).getAllByRole("listitem").length,
      within(wins).getByText("Walk 5 km").textContent,
      history.length,
    ]).toEqual([2, "Walk 5 km", steps]);
  });

  it("History says so when there is none", async () => {
    await open({ ...SAMPLE_GOAL, wins: [], history: [] });
    await userEvent.setup({ delay: null }).click(screen.getByRole("tab", { name: "History" }));
    expect(await screen.findByText(words.noHistory)).toBeInTheDocument();
  });
});

describe("a kept copy from before", () => {
  it("does not crash the page when offline, and is replaced when the server answers", async () => {
    const server = await startGoalServer(SAMPLE_GOAL);
    const { state: _state, ties: _ties, history: _history, ...old } = SAMPLE_GOAL;
    await setMeta(META.goal + GOAL, old);
    server.offline = true;
    const page = openGoal();
    await screen.findByText(words.offlineTitle);
    page.unmount();
    server.offline = false;
    openGoal();
    await screen.findByRole("heading", { level: 1, name: "Sample goal" });
    expect(await getMeta(META.goal + GOAL)).toEqual(SAMPLE_GOAL);
  });
});
