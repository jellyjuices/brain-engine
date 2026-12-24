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
  lines: GrowthLine[];
}

export interface Pair {
  lens: GrowthLens;
  line: GrowthLine;
  later: Later;
}

export const LENSES: GrowthLens[] = [
  {
    slug: "values",
    title: "Values and strengths",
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
  {
    slug: "mindset",
    title: "Mindset",
    lines: [
      {
        date: "2026-04-11",
        text: "Asking for help means I cannot do it → Asking early saves the piece",
        later: [
          {
            date: "2026-10-27",
            text: "I asked Priya about the kiln and nothing bad came of it",
            held: false,
          },
        ],
      },
    ],
  },
  {
    slug: "people",
    title: "People",
    lines: [
      {
        date: "2025-12-15",
        text: "I avoid the market neighbours",
        later: [
          {
            date: "2026-08-30",
            text: "The stall beside mine is who I look for first",
            held: false,
          },
        ],
      },
    ],
  },
];

export const UNCHANGED_LENSES: GrowthLens[] = LENSES.map((lens) => ({
  ...lens,
  lines: lens.lines.map((line) => ({ ...line, later: line.later.filter((l) => l.held) })),
}));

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

export const GROWTH_WORDS = {
  title: "K1 · Then and now",
  scenario: "Scenario",
  scenarios: [
    { value: "pairs", label: "With changes" },
    { value: "none", label: "No changes yet" },
  ],
  glance: "At a glance",
  glanceText: "A potter who teaches on Saturdays. Likes slow work and a full shelf.",
  view: "Then and now",
  viewSub: "What you said before, next to what you say now.",
  pairs: (n: number) => (n === 1 ? "1 change" : `${n} changes`),
  noPairs: "No changes yet",
  noPairsBody:
    "When you look back at something you said and see it another way, both lines show here.",
  first: "You said",
  changed: "Later, different",
  same: "Later, the same",
  settled: "You looked back twice and it was the same.",
  lenses: "Your lenses",
};
