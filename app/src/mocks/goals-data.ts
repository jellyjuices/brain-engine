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
        kind: "rate",
        name: "Host a dinner",
        note: "Once a month",
        done: 1,
        total: 3,
        unit: "months",
      },
      { id: "cabin", kind: "act", name: "One weekend away, all of us" },
    ],
    todos: [
      { id: "ask-noor", text: "Ask Noor to pick a night in January" },
      { id: "table", text: "Borrow two folding chairs", when: "Jan 9" },
    ],
    people: [{ name: "Noor", note: "Free most Thursdays" }],
    history: [{ date: "2026-12-12", kind: "hit", text: "Host a dinner: 1 of 3 months" }],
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
        kind: "count",
        name: "Homes seen in person",
        done: 2,
        total: 6,
        unit: "homes",
        by: "2027-03-15",
      },
      { id: "keys", kind: "act", name: "Hold the keys" },
    ],
    todos: [
      { id: "viewing", text: "Book a viewing near the harbour", when: "Jan 6" },
      { id: "movers", text: "Get a price from two movers" },
      { id: "papers", text: "Find my last three tax letters" },
    ],
    notes: [
      { kind: "project", label: "Projects", title: "Apartment search" },
      { kind: "decision", label: "Decisions", title: "Bring the car or sell it" },
    ],
    history: [
      { date: "2026-12-19", kind: "hit", text: "Homes seen in person: 2 of 6 homes" },
      { date: "2026-11-28", kind: "hit", text: "Homes seen in person: 1 of 6 homes" },
      { date: "2026-10-30", kind: "hit", text: "Picked the city" },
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
        kind: "step",
        name: "Squat",
        now: { weight: 275, reps: 8 },
        next: { weight: 285, reps: 8 },
      },
      {
        id: "bench",
        kind: "step",
        name: "Bench",
        now: { weight: 225, reps: 5 },
        next: { weight: 235, reps: 5 },
      },
      {
        id: "weight",
        kind: "moving",
        name: "Body weight",
        note: "Before breakfast",
        unit: "lb",
        now: 184,
        next: 178,
        before: { value: 187, date: "2026-11-01" },
      },
      { id: "stretch", kind: "period", name: "Stretch in the evening", from: "2026-12-08" },
      { id: "shoulders", kind: "see", name: "My shoulders show in a plain T-shirt" },
      { id: "shirt", kind: "act", name: "Wear the green linen shirt to a party" },
    ],
    todos: [
      { id: "gym", text: "Gym session", when: "Mon, Wed, Fri", repeats: true },
      { id: "belt", text: "Buy a lifting belt" },
      { id: "form", text: "Film one squat and check my form" },
    ],
    people: [{ name: "Theo", note: "Benches 340 lb", lineId: "bench" }],
    notes: [{ kind: "project", label: "Projects", title: "Home gym corner" }],
    history: [
      { date: "2026-12-18", kind: "hit", text: "Squat 275 lb × 8" },
      { date: "2026-12-02", kind: "hit", text: "Bench 225 lb × 5" },
      {
        date: "2026-11-15",
        kind: "look back",
        text: "Gym three times a week, for two months",
        words: "Up and down. The weeks with good sleep were easy.",
      },
      { date: "2026-10-21", kind: "hit", text: "Squat 265 lb × 8" },
      { date: "2026-09-09", kind: "hit", text: "Body weight 187 lb" },
      { date: "2026-07-04", kind: "hit", text: "Went to the lake with no shirt on" },
      { date: "2026-03-14", kind: "hit", text: "Squat 245 lb × 8" },
      { date: "2025-11-30", kind: "hit", text: "Bench 205 lb × 5" },
      { date: "2025-09-06", kind: "hit", text: "First gym session with Theo" },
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
