export interface Rung {
  text: string;
  doneAt?: string;
}

export interface Chore {
  title: string;
  done?: boolean;
  due?: string;
}

export const GOAL_TITLE = "Get strong";

export const TARGETS_WORDS = {
  rule: "A target is where you want to get. A to-do is what you do to get there.",
  next: "Next",
  hitTitle: "Hit it?",
  hitBody: (text: string) => `${text}. It gets today's date and counts toward ${GOAL_TITLE}.`,
  hitYes: "Hit it",
  hitNo: "Not yet",
  addTarget: "Add target",
  addTargetHint: "Where do you want to get? Like Bench 245 lb.",
  addTodo: "Add to-do",
  addTodoHint: "What will you do to get there?",
  targetPlaceholder: "Enter a target",
  step1: "1. Tap the next rung",
  step2: "2. The confirm",
  step3: "3. After",
  today: "Today: two alike lists",
  noTargetsNote: "No targets yet. The bar counts to-dos, as it does now.",
  gainLabel: "this month",
};

export const RUNGS_NOW: Rung[] = [
  { text: "Bench 185 lb", doneAt: "Oct 14" },
  { text: "Bench 205 lb" },
  { text: "Bench 225 lb" },
];

export const RUNGS_AFTER: Rung[] = [
  { text: "Bench 185 lb", doneAt: "Oct 14" },
  { text: "Bench 205 lb", doneAt: "Dec 21" },
  { text: "Bench 225 lb" },
];

export const CHORES: Chore[] = [
  { title: "Book a trainer", due: "Fri" },
  { title: "Buy a lifting belt" },
  { title: "Plan the Monday session" },
];

export const CHORES_ONLY: Chore[] = [
  { title: "Book a trainer", due: "Fri" },
  { title: "Buy a lifting belt", done: true },
  { title: "Plan the Monday session" },
  { title: "Find a gym near work", done: true },
];
