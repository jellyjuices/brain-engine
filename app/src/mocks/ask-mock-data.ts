import type { StoredNote } from "@/lib/notes/model.ts";
import type { Card } from "@/lib/notes/card-types.ts";

export type Origin = "You" | "Helper" | "File";
export type Line = { date: string; text: string; note: string; path: string; origin: Origin };
export type Source = { title: string; type: string; date: string; line: string; path: string };
export type Answering = "working" | "answer" | "none" | "failed";

const SAM = "people/Sam Okafor.md";
const NOV14 = "journal/2026-11-14.md";

export function line(date: string, text: string, origin: Origin, note = "Sam Okafor", path = SAM) {
  return { date, text, origin, note, path };
}

function stored(path: string, title: string, type: string, body: string): StoredNote {
  return {
    path,
    title,
    type,
    body,
    description: "",
    tags: [],
    status: "active",
    modified: "2026-12-06",
    meta: {},
    hash: path,
  };
}

export const NOTES = [
  stored(
    SAM,
    "Sam Okafor",
    "person",
    "Friend from university.\n\n- 2026-11-28 Wants a small party",
  ),
  stored("things/Passport.md", "Passport", "thing", "- 2026-11-20 Renewed, new one in 4 weeks"),
  stored(
    "journal/2026-11-20.md",
    "Nov 20",
    "journal",
    "Sent the passport form at the post office.",
  ),
  stored(NOV14, "Nov 14", "journal", "Talked to Lena about a party for Sam."),
];

export const CARD: Card = {
  subject: {
    path: SAM,
    title: "Sam Okafor",
    type: "person",
    description: "Friend from university.",
  },
  todo: [{ text: "Buy Sam a gift", path: SAM, noteTitle: "Sam Okafor", due: "2026-12-18" }],
  next: { date: "2026-12-19", text: "Sam's party at Lena's place", path: SAM },
  history: [{ date: "2026-12-06", text: "Party moved to Sat Dec 19 at Lena's place.", path: SAM }],
  relations: [],
  related: [],
};

export const QUESTION = "when is Sam's party?";

export const ANSWER =
  "Sam's party is on Saturday, December 19 at 7 pm, at Lena's place. It moved there from The Bellwoods on December 12.";

export const SOURCES: Source[] = [
  {
    title: "Sam Okafor",
    type: "person",
    date: "2026-12-06",
    line: "Party moved to Sat Dec 19, 7 pm, at Lena's place.",
    path: SAM,
  },
  {
    title: "Nov 14",
    type: "journal",
    date: "2026-11-14",
    line: "Lena says the party moves from The Bellwoods to her place.",
    path: NOV14,
  },
];

export const TIMELINE: Line[] = [
  line("2026-12-07", "Sam is now vegetarian.", "Helper"),
  line("2026-12-06", "Party moved to Sat Dec 19, 7 pm, at Lena's place.", "Helper"),
  line("2026-12-02", "New address: 41 Grace St.", "File"),
  line("2026-11-28", "Wants a small party this year, at home.", "You"),
  line("2026-11-14", "Likes the Raptors. Does not like surprise parties.", "You"),
  line(
    "2026-10-30",
    "Party on Dec 12 at The Bellwoods, 8 pm.",
    "File",
    "Party invite",
    "sources/i.md",
  ),
  line("2026-10-03", "Started a new job at the library.", "You"),
  line("2026-09-21", "Birthday is Dec 12.", "You"),
];
