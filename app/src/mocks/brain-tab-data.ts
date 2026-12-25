import { TrophyIcon } from "@phosphor-icons/react";
import { copy } from "@/content/index.ts";
import { folderLook, kindLook, type KindLook } from "@/lib/notes/kinds.ts";

export interface BrainItem {
  title: string;
  sub: string;
  open?: number;
}

export type BrainFolder = keyof typeof copy.notes.folders | "decisions";
export type BrainView = BrainFolder | "wins" | "archive";

export interface Win {
  text: string;
  date: string;
}

export interface BrainSample {
  folders: Record<BrainFolder, BrainItem[]>;
  decided: BrainItem[];
  archive: BrainItem[];
  wins: Win[];
}

export const BRAIN_WORDS = {
  b1: "B1 · Brain tab",
  views: [
    { value: "full", label: "Full" },
    { value: "fresh", label: "New brain" },
    { value: "loading", label: "Loading" },
    { value: "offline", label: "Offline" },
    { value: "offlineEmpty", label: "Offline, no notes" },
    { value: "error", label: "Error" },
  ],
  decisions: "Decisions",
  openDecisions: (count: number) => (count === 1 ? "1 open" : `${count} open`),
  decided: "Decided",
  wins: "Wins",
  winCount: (count: number) => (count === 1 ? "1 win" : `${count} wins`),
  addWin: "Add a win",
  winSheet: { title: "Add a win", label: "What went well?", button: "Add win" },
  winAdded: "Added to Wins",
  noWins: "No wins yet",
  opens: (title: string) => `Opens ${title}`,
};

export const FIRST_FOLDERS: BrainFolder[] = ["areas", "projects", "people", "events"];
export const OTHER_FOLDERS: BrainFolder[] = [
  "groups",
  "places",
  "things",
  "topics",
  "journal",
  "resources",
  "me",
];

export const WINS_LOOK: KindLook = { ...kindLook("other"), icon: TrophyIcon };

export function brainLook(folder: BrainFolder): KindLook {
  return folder === "decisions" ? kindLook("decision") : folderLook(folder);
}

export function brainTitle(folder: BrainFolder): string {
  return folder === "decisions" ? BRAIN_WORDS.decisions : copy.notes.folders[folder];
}

function item(title: string, sub: string, open = 0): BrainItem {
  return { title, sub, open };
}

const FULL: BrainSample = {
  folders: {
    areas: [
      item("Career", "Work, clients and what comes next", 4),
      item("Health", "Sleep, food and check-ups", 2),
      item("Home", "The house and the garden", 5),
    ],
    projects: [
      item("Kitchen reno", "New counters and a deeper sink", 5),
      item("Spring garden", "Raised beds by the south fence", 1),
    ],
    people: [
      item("Ines Okafor", "Neighbour. Lends tools and plants tomatoes", 1),
      item("Mika Laine", "Friend from the swim club"),
      item("Theo Brandt", "Contractor for the kitchen", 2),
    ],
    events: [
      item("Counter fitting", "January 14, 2027, with Theo Brandt", 1),
      item("Swim club dinner", "January 23, 2027, with Mika Laine"),
    ],
    decisions: [
      item("Do we move the sink under the window?", "Home · Decide by January 5, 2027"),
      item("Do I take the four-day contract?", "Career, Health · No date"),
    ],
    groups: [item("Swim club", "Saturday mornings at the rec centre")],
    places: [item("Rec centre", "Pool, sauna and the quiet café")],
    things: [item("Old van", "Needs new tires before spring", 1)],
    topics: [
      item("Composting", "What goes in and what does not"),
      item("Pour-over coffee", "Grind, water and time"),
    ],
    journal: [
      item("Walk after the dentist", "December 19, 2026"),
      item("Slow Sunday", "December 13, 2026"),
    ],
    resources: [item("Counter quote", "Three materials with prices", 1)],
    me: [
      item("Energy", "What gives it and what takes it"),
      item("Strengths", "What others come to you for"),
    ],
  },
  decided: [item("Do we keep the old van?", "Home · Decided November 28, 2026")],
  archive: [item("Bathroom reno", "Finished in October 2026")],
  wins: [
    { text: "Ines said the garden plan is the best one on the street", date: "2026-12-18" },
    { text: "Fixed the van door without a mechanic", date: "2026-12-06" },
    { text: "Said no to a weekend job", date: "2026-11-21" },
  ],
};

const FRESH: BrainSample = {
  folders: {
    areas: [],
    projects: [],
    people: [],
    events: [],
    decisions: [],
    groups: [],
    places: [],
    things: [],
    topics: [],
    journal: [],
    resources: [],
    me: [],
  },
  decided: [],
  archive: [],
  wins: [],
};

export const BRAIN_SAMPLES: Record<string, BrainSample> = { full: FULL, fresh: FRESH };
