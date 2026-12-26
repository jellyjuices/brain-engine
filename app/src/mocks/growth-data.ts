import { longDate, type StoredNote } from "@/lib/notes/model.ts";
import { timelineMonths } from "@/lib/notes/timeline.ts";
import type { Folder } from "@/screens/brain/folders.ts";

export interface Answer {
  date: string;
  text: string;
}

export interface AnswerGroup {
  newest: Answer;
  older: Answer[];
}

export interface GrowthLens {
  slug: string;
  title: string;
  description: string;
  groups: AnswerGroup[];
}

interface TimelineGroup {
  lens: GrowthLens;
  group: AnswerGroup;
}

export const OTHER_COUNTS: Record<Exclude<Folder, "me">, number> = {
  areas: 6,
  projects: 3,
  people: 14,
  groups: 2,
  places: 4,
  things: 5,
  topics: 8,
  events: 3,
  journal: 41,
  resources: 7,
};

export const LENSES: GrowthLens[] = [
  {
    slug: "mindset",
    title: "Mindset",
    description:
      "The thoughts that come up most, what sets them off, and the beliefs I am rewriting.",
    groups: [
      {
        newest: {
          date: "2026-10-27",
          text: "I asked about the kiln on the first day and I felt relieved",
        },
        older: [{ date: "2026-04-11", text: "Asking for help means I cannot do it" }],
      },
    ],
  },
  {
    slug: "people",
    title: "People",
    description: "The people and groups around me, and which ones give or take energy.",
    groups: [
      {
        newest: { date: "2026-12-02", text: "Theo is the first person I call after a hard class" },
        older: [],
      },
      {
        newest: {
          date: "2026-08-30",
          text: "I said no to the extra class and I had more to give on Saturday",
        },
        older: [{ date: "2025-12-15", text: "I let people down when I say no" }],
      },
    ],
  },
  {
    slug: "values",
    title: "Values and strengths",
    description: "What matters most to me, what people come to me for, and which needs are low.",
    groups: [
      {
        newest: { date: "2026-12-06", text: "A slow week is when my best glazes happen" },
        older: [{ date: "2025-10-02", text: "I only feel useful when I am busy" }],
      },
      {
        newest: { date: "2026-11-18", text: "Teaching the Saturday class shows me what I know" },
        older: [],
      },
      {
        newest: { date: "2026-08-14", text: "Yes. I turned down the bulk mug order" },
        older: [
          { date: "2025-03-20", text: "Good and slow still wins for me" },
          { date: "2024-03-09", text: "I would rather make one good bowl than ten quick ones" },
        ],
      },
    ],
  },
];

export const FIRST_LENSES: GrowthLens[] = LENSES.map((lens) => ({
  ...lens,
  groups: lens.groups.map(({ newest }) => ({ newest, older: [] })),
}));

function lensNote(slug: string, title: string, description: string, body = ""): StoredNote {
  return {
    path: `me/${slug}.md`,
    type: "Lens",
    title,
    description,
    tags: [],
    status: "",
    modified: "2026-12-06",
    meta: {},
    body,
    hash: slug,
  };
}

export const GLANCE = lensNote(
  "profile",
  "At a glance",
  "A short summary built from the other lens notes. The owner verifies every line.",
  "# What we know\n\n- I teach pottery on Saturdays\n- I like slow work and a full shelf\n- I keep one evening a week with no plans",
);

export function noteOf(lens: GrowthLens): StoredNote {
  return lensNote(lens.slug, lens.title, lens.description);
}

export function answerMonths(lenses: GrowthLens[]) {
  const all = lenses
    .flatMap((lens) => lens.groups.map((group): TimelineGroup => ({ lens, group })))
    .sort((a, b) => b.group.newest.date.localeCompare(a.group.newest.date));
  const lines = all.map(({ group }, i) => ({
    ...group.newest,
    path: String(i),
    origin: "you" as const,
  }));
  return timelineMonths(lines).map(({ month, label, lines: inMonth }) => ({
    month,
    label,
    groups: inMonth.map(({ path }) => all[Number(path)]!),
  }));
}

export function dateWithYear(iso: string) {
  return `${longDate(iso)} ${iso.slice(0, 4)}`;
}
