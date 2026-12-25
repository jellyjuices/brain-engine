import type { StoredNote } from "@/lib/notes/model.ts";
import type { Folder } from "@/screens/brain/folders.ts";

export interface Later {
  date: string;
  text: string;
  held: boolean;
}

export interface GrowthLine {
  date: string;
  text: string;
  later: Later[];
}

export interface GrowthLens {
  slug: string;
  title: string;
  description: string;
  lines: GrowthLine[];
}

interface Pair {
  lens: GrowthLens;
  line: GrowthLine;
  later: Later;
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
    lines: [
      {
        date: "2026-04-11",
        text: "Asking for help means I cannot do it → Asking early saves the piece",
        later: [
          {
            date: "2026-10-27",
            text: "I asked about the kiln on the first day and I felt relieved",
            held: false,
          },
        ],
      },
    ],
  },
  {
    slug: "people",
    title: "People",
    description: "The people and groups around me, and which ones give or take energy.",
    lines: [
      {
        date: "2025-12-15",
        text: "I let people down when I say no",
        later: [
          {
            date: "2026-08-30",
            text: "I said no to the extra class and I had more to give on Saturday",
            held: false,
          },
        ],
      },
    ],
  },
  {
    slug: "values",
    title: "Values and strengths",
    description: "What matters most to me, what people come to me for, and which needs are low.",
    lines: [
      {
        date: "2026-11-18",
        text: "Teaching the Saturday class shows me what I know",
        later: [],
      },
      {
        date: "2025-10-02",
        text: "I only feel useful when I am busy",
        later: [
          {
            date: "2026-12-06",
            text: "A slow week is when my best glazes happen",
            held: false,
          },
        ],
      },
      {
        date: "2024-03-09",
        text: "I would rather make one good bowl than ten quick ones",
        later: [
          { date: "2025-03-20", text: "Good and slow still wins for me", held: true },
          { date: "2026-05-14", text: "Yes. I turned down the bulk mug order", held: true },
        ],
      },
    ],
  },
];

export const UNCHANGED_LENSES: GrowthLens[] = LENSES.map((lens) => ({
  ...lens,
  lines: lens.lines.map((line) => ({ ...line, later: line.later.filter((l) => l.held) })),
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
  "# What we know\n\n- I teach pottery on Saturdays\n- I like slow work and a full shelf\n- I say no more often than I did last year",
);

export function noteOf(lens: GrowthLens): StoredNote {
  return lensNote(lens.slug, lens.title, lens.description);
}

export function changedPairs(lenses: GrowthLens[]): Pair[] {
  return lenses
    .flatMap((lens) =>
      lens.lines.flatMap((line) =>
        line.later.filter((l) => !l.held).map((later) => ({ lens, line, later })),
      ),
    )
    .sort((a, b) => b.later.date.localeCompare(a.later.date));
}

export function isSettled(line: GrowthLine) {
  return line.later.filter((l) => l.held).length >= 2;
}

export function dayLabel(iso: string) {
  return new Intl.DateTimeFormat("en-CA", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(`${iso}T12:00`));
}
