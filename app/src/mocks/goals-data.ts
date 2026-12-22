import { MORE_GOALS } from "./goals-data-more.ts";
import type { Goal, Scenario, Tie } from "./goals-types.ts";

export const FULL_GOAL = "jacked";
export const NEW_GOAL = "sail";

const LEAD_GOALS: Goal[] = [
  {
    id: "friends",
    title: "See friends more",
    areas: ["relationships", "rest-and-fun"],
    why: "I laugh more, and I sleep better after a night with them.",
    date: "2027-02-28",
    moved: "2026-12-12",
    lines: [
      {
        id: "dinner",
        name: "Host a dinner",
        rows: [
          { id: "dinner-1", text: "Pick the menu" },
          { id: "dinner-2", text: "Invite six people" },
        ],
      },
      { id: "cabin", name: "One weekend away, all of us", rows: [] },
    ],
    todos: [
      { id: "ask-noor", text: "Ask Noor to pick a night in January" },
      { id: "table", text: "Borrow two folding chairs", due: "2027-01-09" },
    ],
    people: [{ name: "Noor", note: "Free most Thursdays" }],
    history: [{ date: "2026-12-12", text: "Host a dinner: 1 of 3 months" }],
  },
  {
    id: "move",
    title: "Move to a new city",
    areas: ["home", "sense-of-self"],
    why: "I want to walk out my door and be near the sea.",
    date: "2027-05-01",
    moved: "2026-12-19",
    lines: [
      {
        id: "visits",
        name: "Homes seen in person",
        rows: [
          { id: "visits-1", text: "One near the harbour" },
          { id: "visits-2", text: "One with a garden" },
          { id: "visits-3", text: "One close to a school" },
        ],
      },
      { id: "keys", name: "Hold the keys", rows: [] },
    ],
    todos: [
      { id: "viewing", text: "Book a viewing near the harbour", due: "2027-01-06" },
      { id: "movers", text: "Get a price from two movers" },
      { id: "papers", text: "Find my last three tax letters" },
    ],
    notes: [
      { kind: "project", label: "Projects", title: "Apartment search" },
      { kind: "decision", label: "Decisions", title: "Bring the car or sell it" },
    ],
    history: [
      { date: "2026-12-19", text: "Homes seen in person: 2 of 6 homes" },
      { date: "2026-11-28", text: "Homes seen in person: 1 of 6 homes" },
      { date: "2026-10-30", text: "Picked the city" },
    ],
  },
  {
    id: FULL_GOAL,
    title: "Get jacked",
    areas: ["fitness", "health"],
    why: "I want to take my shirt off at the lake and feel strong in my own skin.",
    date: "2027-07-01",
    moved: "2026-12-18",
    lines: [
      {
        id: "squat",
        name: "Squat",
        rows: [
          { id: "squat-1", text: "285 lb × 8" },
          { id: "squat-2", text: "300 lb × 8" },
          { id: "squat-3", text: "315 lb × 5" },
        ],
      },
      {
        id: "bench",
        name: "Bench",
        rows: [
          { id: "bench-1", text: "235 lb × 5" },
          { id: "bench-2", text: "245 lb × 5" },
        ],
      },
      { id: "weight", name: "Body weight", rows: [{ id: "weight-1", text: "178 lb" }] },
      {
        id: "stretch",
        name: "Stretch in the evening",
        rows: [{ id: "stretch-1", text: "One full month" }],
      },
      { id: "shoulders", name: "My shoulders show in a plain T-shirt", rows: [] },
      { id: "shirt", name: "Wear the green linen shirt to a party", rows: [] },
    ],
    todos: [
      { id: "gym", text: "Gym session", every: "2 days" },
      { id: "belt", text: "Buy a lifting belt" },
      { id: "form", text: "Film one squat and check my form" },
    ],
    people: [{ name: "Theo", note: "Benches 340 lb", lineId: "bench" }],
    notes: [{ kind: "project", label: "Projects", title: "Home gym corner" }],
    history: [
      { date: "2026-12-18", text: "Squat: 275 lb × 8" },
      { date: "2026-12-02", text: "Bench: 225 lb × 5" },
      {
        date: "2026-11-15",
        text: "Gym three times a week, for two months",
        words: "Up and down. The weeks with good sleep were easy.",
      },
      { date: "2026-10-21", text: "Squat: 265 lb × 8" },
      { date: "2026-09-09", text: "Body weight: 187 lb" },
      { date: "2026-07-04", text: "Went to the lake with no shirt on" },
      { date: "2026-03-14", text: "Squat: 245 lb × 8" },
      { date: "2025-11-30", text: "Bench: 205 lb × 5" },
      { date: "2025-09-06", text: "First gym session with Theo" },
    ],
  },
];

const ALL_GOALS = [...LEAD_GOALS, ...MORE_GOALS];

const TIES: Tie[] = [
  { from: "sleep", to: FULL_GOAL, blocks: true },
  { from: "money", to: "move", blocks: true },
  { from: FULL_GOAL, to: "half", blocks: true },
  { from: FULL_GOAL, to: "cook", blocks: false },
  { from: "friends", to: "spanish", blocks: false },
];

function comeBack(goal: Goal): Goal {
  return goal.stop?.kind === "paused" ? { ...goal, stop: undefined, isBack: true } : goal;
}

export function scenarioData(scenario: Scenario): { goals: Goal[]; ties: Tie[] } {
  if (scenario === "none") return { goals: [], ties: [] };
  if (scenario === "one")
    return { goals: ALL_GOALS.filter((goal) => goal.id === NEW_GOAL), ties: [] };
  if (scenario === "back") return { goals: ALL_GOALS.map(comeBack), ties: TIES };
  return { goals: ALL_GOALS, ties: TIES };
}
