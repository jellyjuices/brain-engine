import "fake-indexeddb/auto";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { GoalView } from "@shared/todos/index.ts";
import { go } from "@/lib/platform/router.ts";
import { GoalScreen } from "@/screens/goal/goal.tsx";
import { copy } from "@/content/index.ts";
import { unlockTestVault } from "../../helpers.ts";
import { reply } from "../../shell/shell-setup.tsx";
import { BARE_GOAL, SAMPLE_GOAL } from "../goals/goal-fixture.ts";

function open(goal: GoalView) {
  vi.stubGlobal(
    "fetch",
    vi.fn(() => Promise.resolve(reply(200, goal))),
  );
  go("/goal/goals/sample-goal.md");
  render(<GoalScreen />);
}

beforeAll(unlockTestVault);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("goal page", () => {
  it.each([
    [copy.goals.nextStep, "Book a sample visit"],
    [copy.goals.about, "Hike a whole sample trail."],
    [copy.goals.why, "Feel strong on hikes."],
    [copy.goals.todos, "Pack a sample bag"],
    [copy.goals.targets, "Second sample target"],
    [copy.goals.subgoals, "Run more"],
    [copy.goals.wins, "First sample target"],
    [copy.goals.decisions, "Sample decision?"],
    [copy.goals.projects, "Sample project"],
    [copy.goals.people, "Alex Sample"],
    [copy.goals.groups, "Sample club"],
    [copy.goals.topics, "Sample topic"],
    [copy.notes.related, "Sample walk"],
    [copy.notes.notes, "Felt good on the sample hill."],
  ])("shows %s from the goal API", async (section, text) => {
    open(SAMPLE_GOAL);
    const part = await screen.findByRole("region", { name: section });
    expect(within(part).getByText(text, { exact: false })).toBeInTheDocument();
  });

  it("a goal with nothing to show draws no section heading and no progress bar", async () => {
    open(BARE_GOAL);
    await screen.findByRole("heading", { level: 1, name: "Sample goal" });
    expect([
      screen.queryAllByRole("heading", { level: 2 }).map((h) => h.textContent),
      screen.queryByRole("progressbar"),
    ]).toEqual([[], null]);
  });

  it("a goal with no to-dos shows no To-dos heading and one Add to-do button", async () => {
    open({ ...SAMPLE_GOAL, next: undefined, toward: [] });
    await screen.findByRole("region", { name: copy.goals.targets });
    expect([
      screen.queryByRole("heading", { name: copy.goals.todos }),
      screen.getAllByRole("button", { name: copy.goals.addTodo }).length,
    ]).toEqual([null, 1]);
  });

  it("a section of only spaces draws no heading", async () => {
    open({ ...BARE_GOAL, description: "  ", why: "\n", notes: " \n " });
    await screen.findByRole("heading", { level: 1, name: "Sample goal" });
    expect(screen.queryAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([]);
  });

  it("names each life area of the goal under the title", async () => {
    open({ ...SAMPLE_GOAL, areas: ["health", "fitness"] });
    const header = (await screen.findByRole("heading", { name: "Sample goal" })).closest("header");
    expect(
      ["Health", "Fitness"].map(
        (name) => within(header as HTMLElement).getByRole("button", { name }).textContent,
      ),
    ).toEqual(["Health", "Fitness"]);
  });

  it("a person row shows the role the goal gives them", async () => {
    open(SAMPLE_GOAL);
    const people = await screen.findByRole("region", { name: copy.goals.people });
    expect(within(people).getByRole("link", { name: /Alex Sample/ })).toHaveTextContent("coach");
  });
});
