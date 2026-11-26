import type { WhenChipProps } from "@/components/when-chip/when-chip.tsx";

export type ItemKind = "todo" | "fact" | "note" | "goal_idea";

export type FoundItem = {
  id: string;
  kind: ItemKind;
  text: string;
  subject?: string;
  areas?: string[];
  when?: WhenChipProps;
  check?: boolean;
  feeling?: boolean;
};

export type SourceState = "reading" | "ready" | "failed";

export type FoundSource = {
  kind: "journal" | "intake";
  id: string;
  title: string;
  day: string;
  date: string;
  dateLabel: string;
  state: SourceState;
  items: FoundItem[];
};

export type Capture = { kind: "capture"; id: string; text: string; guess: boolean };

export type UnsortedRow = Capture | FoundSource;

export type Move = { subject: string; areas: string[] };

export type Draft = { removed: string[]; moved: Record<string, Move> };

export const EMPTY_DRAFT: Draft = { removed: [], moved: {} };

export const SUBJECTS = [
  { title: "Health", type: "Topic", areas: ["health"] },
  { title: "Home", type: "Area", areas: ["home"] },
  { title: "Maya", type: "Person", areas: ["relationships"] },
  { title: "Money", type: "Area", areas: ["money"] },
  { title: "Riverside Park", type: "Place", areas: ["health"] },
  { title: "Sam", type: "Person", areas: ["relationships"] },
  { title: "Work", type: "Area", areas: ["career"] },
  { title: "General", type: "Area", areas: ["general"] },
];

const maya = ["relationships"];

export const ROWS: UnsortedRow[] = [
  {
    kind: "journal",
    id: "walk",
    title: "Walk after work",
    day: "Tue, Nov 24",
    date: "2026-11-24",
    dateLabel: "Nov 24",
    state: "reading",
    items: [
      { id: "w1", kind: "todo", text: "Ask Sam for the trail map", subject: "Sam", areas: maya },
      {
        id: "w2",
        kind: "fact",
        text: "The river path is lit until 9",
        subject: "Riverside Park",
        areas: ["health"],
      },
    ],
  },
  { kind: "capture", id: "card", text: "Pick up a birthday card for Maya", guess: true },
  {
    kind: "intake",
    id: "heavy",
    title: "What has felt heavy this week?",
    day: "Mon, Nov 23",
    date: "2026-11-23",
    dateLabel: "Nov 23",
    state: "ready",
    items: [
      {
        id: "h1",
        kind: "todo",
        text: "Book a dentist cleaning",
        subject: "Health",
        areas: ["health"],
        when: { label: "Mon, Nov 30", status: "due" },
      },
      { id: "h2", kind: "todo", text: "Call Maya about the move", subject: "Maya", areas: maya },
      {
        id: "h3",
        kind: "fact",
        text: "Starts her new job in January",
        subject: "Maya",
        areas: maya,
      },
      {
        id: "h4",
        kind: "note",
        text: "sleep has been short since the clocks changed",
        subject: "Health",
        areas: ["health"],
        feeling: true,
      },
      { id: "h5", kind: "goal_idea", text: "Run a 10K in the spring" },
    ],
  },
  {
    kind: "intake",
    id: "sundays",
    title: "What would make Sundays feel lighter?",
    day: "Mon, Nov 23",
    date: "2026-11-23",
    dateLabel: "Nov 23",
    state: "failed",
    items: [
      { id: "s1", kind: "todo", text: "Meal prep on Saturday", subject: "Home", areas: ["home"] },
      {
        id: "s2",
        kind: "note",
        text: "lighter after a walk",
        subject: "Riverside Park",
        areas: ["health"],
        feeling: true,
      },
    ],
  },
  { kind: "capture", id: "tires", text: "Look up winter tires", guess: false },
  {
    kind: "journal",
    id: "sunday",
    title: "Sunday, too much at once",
    day: "Sun, Nov 22",
    date: "2026-11-22",
    dateLabel: "Nov 22",
    state: "ready",
    items: [
      {
        id: "j1",
        kind: "todo",
        text: "Renew the car insurance",
        subject: "Money",
        areas: ["money"],
        when: { label: "Fri, Dec 4", status: "due" },
      },
      {
        id: "j2",
        kind: "todo",
        text: "Text Maya back about Saturday",
        subject: "Maya",
        areas: maya,
      },
      {
        id: "j3",
        kind: "todo",
        text: "Look at bike lights",
        subject: "General",
        areas: ["general"],
        check: true,
      },
      { id: "j4", kind: "fact", text: "Rent goes up in March", subject: "Home", areas: ["home"] },
      {
        id: "j5",
        kind: "note",
        text: "behind on everything at work",
        subject: "Work",
        areas: ["career"],
        feeling: true,
      },
    ],
  },
];
