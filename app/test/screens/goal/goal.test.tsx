import "fake-indexeddb/auto";
import { screen, within } from "@testing-library/react";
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
  it("shows the date above the name, with the options and no name to type into", async () => {
    await open({ ...SAMPLE_GOAL, when: "2027-07-01" });
    const header = screen.getByRole("heading", { level: 1 }).closest("header")!;
    expect([
      within(header)
        .getAllByRole("button")
        .map((button) => button.getAttribute("aria-label")),
      within(header).queryByRole("textbox"),
      within(header).getByText("By Jul 1").textContent,
    ]).toEqual([[copy.common.back, "Options for Sample goal"], null, "By Jul 1"]);
  });
});

describe("goal page, Now tab", () => {
  it("has the next to-do, the targets and more to-dos, with their ticks and swipes", async () => {
    const [visit, bag] = SAMPLE_GOAL.toward;
    await open({ ...SAMPLE_GOAL, toward: [visit!, { ...bag!, done: true }] });
    const next = screen.getByRole("region", { name: words.nextTodo });
    expect([tabs(), headings(), boxesIn(words.nextTodo), boxesIn(words.moreTodos)]).toEqual([
      ["Now", "Linked", "Timeline"],
      [words.nextTodo, words.targets, words.moreTodos],
      ["Book a sample visit"],
      ["Pack a sample bag"],
    ]);
    expect(screen.getByRole("checkbox", { name: "Pack a sample bag" })).toBeChecked();
    expect(
      [copy.common.today, copy.common.delete].map(
        (name) => within(next).getByRole("button", { name }).textContent,
      ),
    ).toEqual(["Today", "Delete"]);
  });

  it("a target has a circle for each open row, and its own only when no row is open", async () => {
    const done = [{ text: "135 lb × 8", done: true, doneAt: "2026-10-18" }];
    await open({ ...SQUAT_GOAL, targets: [...SQUAT_GOAL.targets, target("Bench", done)] });
    expect(boxesIn(words.targets)).toEqual([
      "285 lb × 8",
      "295 lb × 8",
      "Wear the green linen shirt",
      "Bench",
    ]);
  });

  it("with no open target and no why, it offers to add both", async () => {
    await open({ ...SAMPLE_GOAL, targets: [], why: "" });
    expect([
      screen.getByRole("button", { name: words.addTarget }).textContent,
      screen.getByRole("button", { name: words.addWhy }).textContent,
    ]).toEqual([words.addTarget, words.addWhy]);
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

  it.each<[string, Partial<GoalView>]>([
    ["a history", { history: SAMPLE_GOAL.history }],
    ["a link", { people: SAMPLE_GOAL.people }],
    ["old notes", { notes: SAMPLE_GOAL.notes }],
  ])("shows its tabs when it has %s", async (_name, parts) => {
    await open({ ...BARE_GOAL, ...parts });
    expect(tabs()).toEqual(["Now", "Linked", "Timeline"]);
  });

  it("shows no rows when it is stopped", async () => {
    await open({ ...BARE_GOAL, state: "archived", stopped: "2026-11-01" });
    expect([screen.queryAllByRole("listitem"), screen.getByText("Archived on Nov 1")]).toEqual([
      [],
      expect.any(HTMLElement),
    ]);
  });
});

describe("a kept copy from before", () => {
  it("does not crash the page when offline, and is replaced when the server answers", async () => {
    const server = await startGoalServer(SAMPLE_GOAL);
    const { state: _state, ties: _ties, history: _history, ...old } = SAMPLE_GOAL;
    await setMeta(META.goal + GOAL, old);
    server.offline = true;
    const page = openGoal();
    await screen.findByText(copy.common.noServer);
    page.unmount();
    server.offline = false;
    openGoal();
    await screen.findByRole("heading", { level: 1, name: "Sample goal" });
    expect(await getMeta(META.goal + GOAL)).toEqual(SAMPLE_GOAL);
  });
});
