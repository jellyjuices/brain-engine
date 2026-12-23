import type { GoalView } from "@shared/todos/index.ts";

const GOAL = "goals/sample-goal.md";

export const SAMPLE_GOAL: GoalView = {
  path: GOAL,
  title: "Sample goal",
  status: "active",
  description: "Hike a whole sample trail.",
  why: "Feel strong on hikes.",
  areas: ["health"],
  hash: "5d41402abc4b2a76b9719d911017c592a1c5b7d4d6f0e8f3b2c1a9e8d7c6b5a4",
  statuses: ["active", "paused", "done", "archived"],
  state: "active",
  backToday: false,
  next: {
    text: "Book a sample visit",
    done: false,
    path: "projects/sample-project.md",
    goal: GOAL,
    ref: "projects/sample-project.md::Book a sample visit",
  },
  ties: [],
  targets: [{ text: "Second sample target", done: false, path: GOAL, goal: GOAL, rows: [] }],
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
  history: [{ date: "2026-11-02", text: "First sample target", kind: "target" }],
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
  description: "",
  why: "",
  next: undefined,
  targets: [],
  toward: [],
  history: [],
  decisions: [],
  projects: [],
  people: [],
  groups: [],
  topics: [],
  related: [],
  notes: "",
};
