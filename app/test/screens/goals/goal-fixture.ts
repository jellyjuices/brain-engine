import type { GoalView } from "@shared/todos/index.ts";

const GOAL = "goals/sample-goal.md";

export const SAMPLE_GOAL: GoalView = {
  path: GOAL,
  title: "Sample goal",
  status: "active",
  percent: 40,
  done: 2,
  total: 5,
  description: "Hike a whole sample trail.",
  why: "Feel strong on hikes.",
  areas: ["health"],
  recent: 2,
  next: {
    text: "Book a sample visit",
    done: false,
    path: "projects/sample-project.md",
    goal: GOAL,
    ref: "projects/sample-project.md::Book a sample visit",
  },
  targets: [{ text: "Second sample target", done: false, path: GOAL, goal: GOAL }],
  toward: [
    {
      text: "Book a sample visit",
      done: false,
      path: "projects/sample-project.md",
      goal: GOAL,
      ref: "projects/sample-project.md::Book a sample visit",
    },
    {
      text: "Pack a sample bag",
      done: false,
      path: GOAL,
      goal: GOAL,
      ref: `${GOAL}::Pack a sample bag`,
    },
  ],
  wins: [
    { date: "2026-11-02", text: "First sample target", kind: "target", path: GOAL, goal: GOAL },
  ],
  subgoals: [
    {
      path: "goals/run-more.md",
      title: "Run more",
      status: "active",
      percent: 50,
      done: 1,
      total: 2,
      areas: ["fitness"],
    },
  ],
  decisions: [{ path: "decisions/sample-decision.md", title: "Sample decision?", status: "open" }],
  projects: [{ path: "projects/sample-project.md", title: "Sample project", type: "Project" }],
  people: [{ path: "people/alex-sample.md", title: "Alex Sample", type: "Person", role: "coach" }],
  groups: [{ path: "groups/sample-club.md", title: "Sample club", type: "Group" }],
  topics: [{ path: "topics/sample-topic.md", title: "Sample topic", type: "Topic" }],
  related: [{ path: "journal/2026-11-02.md", title: "Sample walk", type: "Journal" }],
  notes: "- 2026-11-02 · Felt good on the sample hill.",
};

export const BARE_GOAL: GoalView = {
  ...SAMPLE_GOAL,
  percent: 0,
  done: 0,
  total: 0,
  description: "",
  why: "",
  recent: 0,
  next: undefined,
  targets: [],
  toward: [],
  wins: [],
  subgoals: [],
  decisions: [],
  projects: [],
  people: [],
  groups: [],
  topics: [],
  related: [],
  notes: "",
};
