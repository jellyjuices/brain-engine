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
    [copy.goals.todos, "Book a sample visit"],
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
    [copy.goals.fields.details, "Felt good on the sample hill."],
  ])("shows %s from the goal API", async (section, text) => {
    open(SAMPLE_GOAL);
    const part = await screen.findByRole("region", { name: section });
    expect(within(part).getByText(text, { exact: false })).toBeInTheDocument();
  });

  it("shows no Next step line", async () => {
    open(SAMPLE_GOAL);
    await screen.findByRole("region", { name: copy.goals.todos });
    expect(screen.queryByText(copy.goals.nextStep)).toBeNull();
  });

  it.each([
    [copy.goals.fields.name, "Sample goal"],
    [copy.goals.about, "Hike a whole sample trail."],
    [copy.goals.why, "Feel strong on hikes."],
    [copy.goals.fields.status, "Active"],
    [copy.goals.fields.areas, "Health"],
  ])("lists %s with its value as a tappable row", async (label, value) => {
    open(SAMPLE_GOAL);
    const row = await screen.findByRole("button", { name: new RegExp(`^${label}`) });
    expect(row).toHaveTextContent(value);
  });

  it("a text field with no value says Add and its name", async () => {
    open({ ...SAMPLE_GOAL, why: "" });
    const row = await screen.findByRole("button", { name: new RegExp(`^${copy.goals.why}`) });
    expect(row).toHaveTextContent(copy.goals.fields.addField("why"));
  });

  it("a goal with nothing to show has only the To-dos heading and no progress bar", async () => {
    open(BARE_GOAL);
    await screen.findByRole("heading", { level: 1, name: "Sample goal" });
    expect([
      screen.queryAllByRole("heading", { level: 2 }).map((h) => h.textContent),
      screen.queryByRole("progressbar"),
    ]).toEqual([[copy.goals.todos], null]);
  });

  it("a goal with no to-dos says so in words and keeps one Add to-do button", async () => {
    open({ ...SAMPLE_GOAL, next: undefined, toward: [] });
    const todos = await screen.findByRole("region", { name: copy.goals.todos });
    expect([
      within(todos).getByText(copy.goals.fields.noTodos).textContent,
      within(todos).getAllByRole("button", { name: copy.goals.addTodo }).length,
    ]).toEqual([copy.goals.fields.noTodos, 1]);
  });

  it("a section of only spaces draws no heading", async () => {
    open({ ...BARE_GOAL, description: "  ", why: "\n", notes: " \n " });
    await screen.findByRole("heading", { level: 1, name: "Sample goal" });
    expect(screen.queryAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      copy.goals.todos,
    ]);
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
