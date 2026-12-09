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
    [copy.notes.notes, "Felt good on the sample hill."],
  ])("shows %s from the goal API", async (section, text) => {
    open(SAMPLE_GOAL);
    const part = await screen.findByRole("region", { name: section });
    expect(within(part).getByText(text, { exact: false })).toBeInTheDocument();
  });

  it("keeps a subgoal's to-dos in its card, not in To-dos", async () => {
    open({
      ...SAMPLE_GOAL,
      toward: [
        ...SAMPLE_GOAL.toward,
        { text: "Run 3 km", done: false, path: "goals/run-more.md", goal: "goals/run-more.md" },
      ],
    });
    const todos = await screen.findByRole("region", { name: copy.goals.todos });
    expect(within(todos).queryByText("Run 3 km")).toBeNull();
    const subs = screen.getByRole("region", { name: copy.goals.subgoals });
    expect(within(subs).getByRole("link", { name: /Run more/ })).toHaveAttribute(
      "href",
      expect.stringContaining("run-more"),
    );
  });

  it("says Subgoal above a subgoal's title", async () => {
    open({ ...SAMPLE_GOAL, parent: "goals/get-fit.md" });
    expect(await screen.findByText(copy.goals.subKicker)).toBeInTheDocument();
  });

  it("shows no Next step line", async () => {
    open(SAMPLE_GOAL);
    await screen.findByRole("region", { name: copy.goals.todos });
    expect(screen.queryByText("Next step")).toBeNull();
  });

  it("shows the name as a title you can type into", async () => {
    open(SAMPLE_GOAL);
    const title = await screen.findByRole("textbox", {
      name: copy.goals.fields.edit(copy.goals.fields.name),
    });
    expect(title).toHaveTextContent("Sample goal");
  });

  it.each([
    [copy.goals.about, "Hike a whole sample trail."],
    [copy.goals.why, "Feel strong on hikes."],
  ])("shows %s as page text that opens its edit", async (label, value) => {
    open(SAMPLE_GOAL);
    const text = await screen.findByRole("button", { name: copy.goals.fields.edit(label) });
    expect(text).toHaveTextContent(value);
  });

  it("an empty why shows no heading and nothing to tap", async () => {
    open({ ...SAMPLE_GOAL, why: "" });
    await screen.findByRole("region", { name: copy.goals.about });
    expect([
      screen.queryByRole("region", { name: copy.goals.why }),
      screen.queryByRole("button", { name: copy.goals.fields.edit(copy.goals.why) }),
    ]).toEqual([null, null]);
  });

  it("a goal with nothing to show has no section headings and no progress bar", async () => {
    open(BARE_GOAL);
    await screen.findByRole("heading", { level: 1, name: "Sample goal" });
    expect([
      screen.queryAllByRole("heading", { level: 2 }).map((h) => h.textContent),
      screen.queryByRole("progressbar"),
    ]).toEqual([[], null]);
  });

  it("a goal with no to-dos keeps one Add to-do button and no To-dos heading", async () => {
    open({ ...SAMPLE_GOAL, next: undefined, toward: [] });
    await screen.findByRole("region", { name: copy.goals.about });
    expect([
      screen.queryByRole("region", { name: copy.goals.todos }),
      screen.getAllByRole("button", { name: copy.goals.addTodo }).length,
    ]).toEqual([null, 1]);
  });

  it("a section of only spaces draws no heading", async () => {
    open({ ...BARE_GOAL, description: "  ", why: "\n", notes: " \n " });
    await screen.findByRole("heading", { level: 1, name: "Sample goal" });
    expect(screen.queryAllByRole("heading", { level: 2 })).toEqual([]);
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
