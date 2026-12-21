import { GOAL_TITLE, type Chore } from "./targets-data.ts";

export interface TodoRung {
  text: string;
  doneAt?: string;
  todos: Chore[];
}

export const TODOS_WORDS = {
  loose: "Other to-dos",
  looseHint: `Lead to ${GOAL_TITLE}, but to no target`,
  addInRung: "Add to-do",
  addLoose: "Add to-do",
  landsIn: (text: string) => `Lands under ${text}`,
  landsLoose: `Lands under Other to-dos`,
  closed: "1. Closed",
  open: "2. After a tap on Bench 225 lb",
  inRung: "1. In a target",
  atGoal: "2. At the goal",
  step1: "1. The next rung, with its to-dos",
  step2: "2. The confirm",
  step3: "3. After",
  hitBody: (text: string) => `${text}. It gets today's date and counts toward ${GOAL_TITLE}.`,
  stillOpen: (title: string) => `${title} is still open. It stays under ${GOAL_TITLE}.`,
  wentTo: (title: string) => `${title} stays open. It moved to Other to-dos.`,
  count: (n: number) => (n === 1 ? "1 to-do" : `${n} to-dos`),
  doneCount: (n: number) => `${n} done`,
};

export const RUNGS_TODOS: TodoRung[] = [
  {
    text: "Bench 185 lb",
    doneAt: "Oct 14",
    todos: [
      { title: "Find a gym near work", done: true },
      { title: "Buy a lifting belt", done: true },
    ],
  },
  {
    text: "Bench 205 lb",
    todos: [
      { title: "Book a trainer", due: "Fri" },
      { title: "Add 5 lb each week" },
      { title: "Plan the Monday session", done: true },
    ],
  },
  {
    text: "Bench 225 lb",
    todos: [{ title: "Test a spotter plan" }, { title: "Add a deload week" }],
  },
];

export const LOOSE_TODOS: Chore[] = [{ title: "Sleep 8 hours" }, { title: "Track protein" }];

export const RUNGS_HIT_BEFORE: TodoRung[] = [
  RUNGS_TODOS[0]!,
  {
    text: "Bench 205 lb",
    todos: [
      { title: "Book a trainer", due: "Fri" },
      { title: "Add 5 lb each week", done: true },
    ],
  },
  { text: "Bench 225 lb", todos: [{ title: "Add a deload week" }] },
];

export const RUNGS_HIT_AFTER: TodoRung[] = [
  RUNGS_TODOS[0]!,
  { text: "Bench 205 lb", doneAt: "Dec 21", todos: [{ title: "Add 5 lb each week", done: true }] },
  RUNGS_HIT_BEFORE[2]!,
];

export const LOOSE_AFTER: Chore[] = [{ title: "Book a trainer", due: "Fri" }, ...LOOSE_TODOS];
