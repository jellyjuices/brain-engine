import "fake-indexeddb/auto";
import { screen, within, type BoundFunctions, type queries } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { GoalHistoryEntry, GoalTie, GoalView } from "@shared/todos/index.ts";
import { copy } from "@/content/index.ts";
import { queueCrossOff } from "@/lib/sync/goal-writes.ts";
import { unlockTestVault } from "../../helpers.ts";
import { BARE_GOAL, SAMPLE_GOAL } from "../goals/goal-fixture.ts";
import { endGoalTest, GOAL, openGoal, SQUAT_GOAL, startGoalServer } from "./goal-setup.tsx";

const words = copy.goals;

const TIES: GoalTie[] = [
  { path: "goals/cook.md", title: "Cook food I am proud of", areas: ["health"], kind: "related" },
  { path: "goals/run-far.md", title: "Run far", areas: ["fitness"], kind: "blocking" },
  { path: "goals/sleep-well.md", title: "Sleep well", areas: ["health"], kind: "blockedBy" },
];

const HISTORY: GoalHistoryEntry[] = [
  { date: "2026-10-18", text: "Squat: 275 lb × 8", kind: "row" },
  { date: "2026-03-05", text: "Run 5 km", kind: "target" },
  { date: "2025-09-06", text: "First gym session with Theo", kind: "win" },
  { date: "", text: "Squat: 225 lb × 8", kind: "row" },
];

beforeAll(unlockTestVault);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-11-05T12:00:00") });
});

afterEach(async () => {
  await endGoalTest();
  vi.useRealTimers();
});

async function openTab(goal: GoalView, name: "Linked" | "History") {
  await startGoalServer(goal);
  openGoal();
  await userEvent.setup({ delay: null }).click(await screen.findByRole("tab", { name }));
  return within(await screen.findByRole("tabpanel", { name }));
}

type Part = BoundFunctions<typeof queries>;

function headings(part: Part, level: number) {
  return part.queryAllByRole("heading", { level }).map((heading) => heading.textContent);
}

function rowsOf(part: Part, section: string) {
  return within(part.getByRole("region", { name: section }))
    .getAllByRole("listitem")
    .map((item) => item.textContent);
}

describe("the Linked tab of a goal", () => {
  it("has a group for each kind of link, in the order of the spec, then the notes", async () => {
    const tab = await openTab({ ...SAMPLE_GOAL, ties: TIES }, "Linked");
    expect([headings(tab, 3), headings(tab, 2)]).toEqual([
      [
        "People",
        "Blocked by",
        "Blocking",
        "Related to",
        "Projects",
        "Decisions",
        "Groups",
        "Topics",
        "Related",
      ],
      ["Notes"],
    ]);
  });

  it("shows only the groups that have lines", async () => {
    const tab = await openTab({ ...BARE_GOAL, ties: TIES.slice(2) }, "Linked");
    expect([headings(tab, 3), headings(tab, 2)]).toEqual([["Blocked by"], []]);
  });

  it("shows the words about a person after their name", async () => {
    const people = [{ ...SAMPLE_GOAL.people[0]!, role: "Benches 340 lb" }];
    const tab = await openTab({ ...BARE_GOAL, people }, "Linked");
    expect(tab.getByRole("link", { name: "Alex Sample" }).parentElement).toHaveTextContent(
      "Alex Sample · Benches 340 lb",
    );
  });

  it("shows the words about a linked goal after its name", async () => {
    const ties = [{ ...TIES[0]!, role: "helps with" }];
    const tab = await openTab({ ...BARE_GOAL, ties }, "Linked");
    expect(
      tab.getByRole("link", { name: "Cook food I am proud of" }).parentElement,
    ).toHaveTextContent("Cook food I am proud of · helps with");
  });

  it("opens the goal or the note of each link", async () => {
    const tab = await openTab({ ...SAMPLE_GOAL, ties: TIES }, "Linked");
    expect(tab.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual([
      "/note/people/alex-sample.md",
      "/goal/goals/sleep-well.md",
      "/goal/goals/run-far.md",
      "/goal/goals/cook.md",
      "/note/projects/sample-project.md",
      "/note/decisions/sample-decision.md",
      "/note/groups/sample-club.md",
      "/note/topics/sample-topic.md",
      "/note/journal/2026-11-02.md",
    ]);
  });

  it("shows every line of the old text, and the words of a link in it", async () => {
    const notes = "- Ask [Theo](../people/theo.md) for a plan\n- Slept 8 hours";
    const tab = await openTab({ ...SAMPLE_GOAL, notes }, "Linked");
    const texts = within(tab.getByRole("region", { name: "Notes" })).getAllByRole("button");
    expect(texts.map((text) => text.textContent)).toEqual([
      "Hike a whole sample trail.",
      "- Ask Theo for a plan\n- Slept 8 hours",
    ]);
  });

  it("says No links when there is nothing to show", async () => {
    const tab = await openTab({ ...BARE_GOAL, why: "Feel strong on hikes." }, "Linked");
    expect([tab.getByText("No links").textContent, tab.queryByRole("region")]).toEqual([
      "No links",
      null,
    ]);
  });
});

describe("the History tab of a goal", () => {
  it("has a section for each year, the newest first, and the entries with no date last", async () => {
    const tab = await openTab({ ...SAMPLE_GOAL, history: HISTORY }, "History");
    expect([
      headings(tab, 2),
      rowsOf(tab, "2026"),
      rowsOf(tab, "2025"),
      rowsOf(tab, "No date"),
    ]).toEqual([
      ["2026", "2025", "No date"],
      ["Squat: 275 lb × 8Oct 18", "Run 5 kmMar 5"],
      ["First gym session with TheoSep 6"],
      ["Squat: 225 lb × 8"],
    ]);
  });

  it("has nothing to tap", async () => {
    const tab = await openTab({ ...SAMPLE_GOAL, history: HISTORY }, "History");
    expect([tab.queryAllByRole("button"), tab.queryAllByRole("link")]).toEqual([[], []]);
  });

  it("adds no step to Back", async () => {
    await startGoalServer(SAMPLE_GOAL);
    openGoal();
    const tab = await screen.findByRole("tab", { name: "History" });
    const steps = history.length;
    await userEvent.setup({ delay: null }).click(tab);
    await screen.findByRole("region", { name: "2026" });
    expect(history.length).toBe(steps);
  });

  it("shows a row ticked offline at once", async () => {
    const server = await startGoalServer({ ...SQUAT_GOAL, history: [] });
    openGoal();
    await screen.findByRole("tab", { name: "History" });
    server.offline = true;
    await queueCrossOff({ path: GOAL, text: "Squat", row: "285 lb × 8" });
    await userEvent.setup({ delay: null }).click(screen.getByRole("tab", { name: "History" }));
    const year = await screen.findByRole("region", { name: "2026" });
    expect(within(year).getByRole("listitem")).toHaveTextContent("Squat: 285 lb × 8Nov 5");
  });

  it("says No history when there is none", async () => {
    const tab = await openTab({ ...SAMPLE_GOAL, history: [] }, "History");
    expect(tab.getByText(words.noHistory)).toBeInTheDocument();
  });
});
