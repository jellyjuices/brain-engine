import {
  ArticleIcon,
  ListBulletsIcon,
  ProhibitIcon,
  type Icon as PhosphorIcon,
} from "@phosphor-icons/react";
import { escapeRegex } from "@shared/regex/index.ts";
import { LOCKED_WORDS } from "./settings-page-privacy-words.ts";

export interface PrivateNote {
  id: string;
  type: string;
  title: string;
  body: string;
}

export type WriteLevel = "full" | "headline" | "skip";

export interface IntakePart {
  slug: string;
  title: string;
  about: string;
  level: WriteLevel;
}

export interface WriteOption {
  id: WriteLevel;
  icon: PhosphorIcon;
  title: string;
  sub: string;
}

export const WRITE_LEVELS: WriteOption[] = [
  { id: "full", icon: ArticleIcon, title: "Full", sub: "Saves each answer in your own words" },
  {
    id: "headline",
    icon: ListBulletsIcon,
    title: "Summary",
    sub: "Saves one short line for each answer",
  },
  { id: "skip", icon: ProhibitIcon, title: "Ignore", sub: "Saves nothing about this part" },
];

export function levelSummary(parts: IntakePart[]): string {
  return WRITE_LEVELS.map(({ id, title }) => ({
    title,
    count: parts.filter(({ level }) => level === id).length,
  }))
    .filter(({ count }) => count > 0)
    .map(({ title, count }) => `${title} ${count}`)
    .join(" · ");
}

export const INTAKE_PARTS: IntakePart[] = [
  { slug: "now", title: "Now", about: "What takes up room in your head", level: "full" },
  { slug: "day", title: "A real day", about: "Where you are, and with whom", level: "full" },
  { slug: "people", title: "People", about: "Who gives and who takes energy", level: "full" },
  {
    slug: "values",
    title: "Values and strengths",
    about: "What matters most to you",
    level: "full",
  },
  {
    slug: "wellbeing",
    title: "Wellbeing",
    about: "Sleep, energy, stress and moods",
    level: "headline",
  },
  { slug: "story", title: "Story", about: "The chapters of your life", level: "full" },
  { slug: "identity", title: "Identity", about: "The parts of who you are", level: "headline" },
  {
    slug: "mindset",
    title: "Mindset",
    about: "The thoughts that come up most",
    level: "headline",
  },
  { slug: "future", title: "Future", about: "Your life in 1 and 5 years", level: "full" },
];

export const FIRST_WORDS = ["therapy", "Dr. Osei", "salary"];

export const PRIVATE_NOTES: PrivateNote[] = [
  {
    id: "monday",
    type: "Journal",
    title: "A slow Monday",
    body: "Therapy at 4. I said out loud that the studio is too much for one person.\n\nWalked home the long way.",
  },
  {
    id: "osei",
    type: "Person",
    title: "Dr. Osei",
    body: "Sees me every second Monday.\n\n- Therapy is on the third floor, and the lift is slow\n- He asks good questions and waits",
  },
  {
    id: "sleep",
    type: "Topic",
    title: "Sleep",
    body: "Dr. Osei says to keep the same hour each night.\n\n- No clay after 9\n- Read on paper, not on a screen",
  },
  {
    id: "studio",
    type: "Project",
    title: "Studio lease",
    body: "The rent goes up in March.\n\n- My salary from the Saturday class covers a third\n- Ask Theo about the back room",
  },
  {
    id: "theo",
    type: "Person",
    title: "Theo",
    body: "Runs the glaze room. First person I call after a hard class.",
  },
  {
    id: "kitchen",
    type: "Project",
    title: "Kitchen reno",
    body: "Theo knows a tiler. The counter samples are in the hall.",
  },
  {
    id: "seedlings",
    type: "Topic",
    title: "Seedlings",
    body: "Water them each second day. The tomatoes go out in May.",
  },
  {
    id: "saturday",
    type: "Event",
    title: "Saturday class",
    body: "Ten students, two kilns. Theo loads the second kiln.",
  },
  {
    id: "glaze",
    type: "Topic",
    title: "Glaze tests",
    body: "The ash glaze runs at cone 6. Try it on the small bowls first.",
  },
  {
    id: "mother",
    type: "Person",
    title: "Mum",
    body: "Calls on Sunday. She wants the blue bowl for the hall.",
  },
];

function holdsAny(text: string, words: string[]): boolean {
  return words.some((word) =>
    new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegex(word)}(?![\\p{L}\\p{N}])`, "iu").test(text),
  );
}

export function notesHolding(notes: PrivateNote[], words: string[]): PrivateNote[] {
  return notes.filter(({ title, body }) => holdsAny(`${title}\n${body}`, words));
}

export function closedTitle({ title }: PrivateNote, words: string[]): string {
  return holdsAny(title, words) ? LOCKED_WORDS.hiddenTitle : title;
}
