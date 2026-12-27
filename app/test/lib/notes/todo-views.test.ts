// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TodoView } from "@shared/todos/index.ts";
import golden from "@shared/todos/events.golden.json";
import { groupView, localView, TODO_VIEW_TABS } from "@/lib/notes/todo-views.ts";
import { fixture, NOW, note } from "../../helpers.ts";

const NOTES = [
  ...fixture(),
  note(
    "projects/sample-project.md",
    "# To-dos\n\n- [ ] Send the report · due 2026-11-12\n- [ ] Draft the brief · toward [Sample goal](../goals/sample-goal.md)\n",
    { type: "Project", title: "Sample project" },
  ),
];

function titles(view: TodoView) {
  return groupView(view, localView(NOTES, view, NOW), NOW).map((g) => [
    g.title,
    g.items.map((t) => t.text),
  ]);
}

const RANKED = [
  ...fixture(),
  note(
    "projects/sample-project.md",
    "# To-dos\n\n- [ ] Pay the bill · due 2026-11-09 · priority low\n- [ ] Order the parts · due 2026-11-09\n- [ ] Book the venue · due 2026-11-09 · priority high\n- [ ] Plan the trip · priority low\n- [ ] Pack the bags\n- [ ] Renew the pass · priority high\n",
    { type: "Project", title: "Sample project" },
  ),
];

describe("to-do order from the local copy", () => {
  it("puts High, then normal, then Low inside one date, as the server does", () => {
    const soon = localView(RANKED, "soon", NOW).filter((t) => t.due === "2026-11-09");
    expect(soon.map((t) => t.text)).toEqual([
      "Book the venue",
      "Buy a sample item",
      "Order the parts",
      "Pay the bill",
    ]);
  });

  it("sorts a view with no date group by priority first", () => {
    const noDate = localView(RANKED, "no-date", NOW).map((t) => [t.text, t.priority]);
    expect(noDate).toEqual([
      ["Renew the pass", "high"],
      ["Call back", undefined],
      ["Pack the bags", undefined],
      ["Plan the trip", "low"],
    ]);
  });
});

describe("to-do views from the local copy", () => {
  it("Today holds only real dates, overdue first", () => {
    expect(titles("today")).toEqual([
      ["Overdue", ["Follow up on the report"]],
      ["Due today", ["A sample event", "Make a sample plan"]],
    ]);
  });

  it("Soon groups the next days by day", () => {
    expect(titles("soon")).toEqual([
      ["Mon Nov 9", ["Buy a sample item"]],
      ["Thu Nov 12", ["Send the report"]],
    ]);
  });

  it.each([
    [
      "no-date",
      [
        ["Alex", ["Call back"]],
        ["Sample project", ["Draft the brief"]],
      ],
    ],
    ["on-hold", [["Alex", ["Hear back about the quote"]]]],
    ["by-goal", [["Sample goal", ["Draft the brief"]]]],
  ] as const)("%s groups by its own heading", (view, groups) => {
    expect(titles(view)).toEqual(groups);
  });

  it("All counts every open to-do", () => {
    expect(localView(NOTES, "all", NOW)).toHaveLength(7);
  });
});

function decision(slug: string, meta: Record<string, unknown>) {
  return note(`decisions/${slug}.md`, "# Choices\n", { type: "Decision", title: slug, meta });
}

describe("decisions with a date from the local copy", () => {
  const DECISIONS = [
    decision("Late", { decide_by: "2026-11-01" }),
    decision("Next", { decide_by: "2026-11-09" }),
    decision("Closed", { decide_by: "2026-11-01", status: "decided" }),
    decision("Undated", {}),
  ];

  it.each([
    ["today", ["Decide: Late"]],
    ["soon", ["Decide: Next"]],
    ["no-date", []],
    ["all", ["Decide: Late", "Decide: Next"]],
  ] as const)("%s shows the open ones, as the server does", (view, texts) => {
    const shown = localView(DECISIONS, view, NOW);
    expect(shown.map((t) => t.text)).toEqual(texts);
    expect(shown.every((t) => t.kind === "decision")).toBe(true);
  });
});

describe("events from the local copy", () => {
  const notes = golden.notes.map(({ path, meta }) =>
    note(path, "# Notes\n", { type: meta.type, title: meta.title, status: meta.status, meta }),
  );

  it.each(TODO_VIEW_TABS.map(({ id }) => id))(
    "%s shows the same events and decisions as the server, in the shared cases",
    (view) => {
      const shown = localView(notes, view, golden.now);
      expect(shown.map((t) => [t.kind, t.text, t.due, t.ref])).toEqual(golden.views[view]);
    },
  );
});

function goal(slug: string, meta: Record<string, unknown>, todo?: string) {
  const body = todo ? `# Targets\n\n# To-dos\n\n- [ ] ${todo}\n` : "# Targets\n";
  return note(`goals/${slug}.md`, body, { type: "Goal", title: slug, meta });
}

function toward(slug: string) {
  return `· toward [Goal](../goals/${slug}.md)`;
}

const STOPS = [
  goal("active", { status: "active" }),
  goal("back", { status: "paused", back: NOW }),
  goal("paused", { status: "paused", back: "2026-11-06" }),
  goal("done", { status: "done", stopped: "2026-11-01" }),
  note(
    "projects/plan.md",
    `# To-dos\n\n- [ ] One ${toward("active")}\n- [ ] Two ${toward("back")}\n- [ ] Three ${toward("paused")}\n- [ ] Four ${toward("done")} ${toward("active")}\n- [ ] Five ${toward("gone")}\n`,
    { type: "Project", title: "Plan" },
  ),
];

describe("to-dos of stopped goals", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(`${NOW}T09:00:00`));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("By goal leaves out a to-do when every goal it is toward has stopped, as the server does", () => {
    const texts = localView(STOPS, "by-goal", NOW).map((t) => t.text);
    expect([...texts].sort()).toEqual(["Five", "Four", "One", "Two"]);
  });

  it("All still shows a to-do whose goal has stopped", () => {
    expect(localView(STOPS, "all", NOW).map((t) => t.text)).toContain("Three");
  });

  it("By goal shows a to-do that sits in a goal's own note, under each active goal it is for", () => {
    const own = [
      goal("active", { status: "active" }, `In active ${toward("back")}`),
      goal("back", { status: "paused", back: NOW }, `In back ${toward("paused")}`),
      goal("paused", { status: "paused", back: "2026-11-06" }, "In paused"),
      goal("done", { status: "done", stopped: "2026-11-01" }, "In done"),
      goal("archived", { status: "archived", stopped: "2026-11-01" }, "In archived"),
    ];
    const groups = groupView("by-goal", localView(own, "by-goal", NOW), NOW);
    expect(groups.map((g) => [g.title, g.items.map((t) => t.text)])).toEqual([
      ["active", ["In active"]],
      ["back", ["In active", "In back"]],
    ]);
  });
});
