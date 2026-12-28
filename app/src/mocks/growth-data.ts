type LineState = "said" | "changed" | "holds" | "settled";

export interface GrowthLine {
  date: string;
  text: string;
  state: LineState;
}

export interface LensLine {
  id: string;
  lens: LensName;
  lines: [GrowthLine, ...GrowthLine[]];
}

export type LensName = "values" | "mindset" | "now";

export interface ChangedPair {
  id: string;
  lens: LensName;
  before: GrowthLine;
  now: GrowthLine;
}

export type GrowthScenario = "changed" | "empty" | "loading" | "error" | "offline";

export const GROWTH_SCENARIOS: { value: GrowthScenario; label: string }[] = [
  { value: "changed", label: "Changed answers" },
  { value: "empty", label: "Empty" },
  { value: "loading", label: "Loading" },
  { value: "error", label: "Error" },
  { value: "offline", label: "Offline" },
];

export const GROWTH_WORDS = {
  g1: "G1 · Option A · Then and now as two lines",
  g1Pick:
    "My pick. Both answers have the same size, and the old one comes first, the same as in the lens note. Try: tap an answer to open its note.",
  g2: "G2 · Option B · Now, with the old answer small below",
  g2Pick:
    "Not my pick. It is shorter to scroll, but the old answer reads like a footnote. Try: tap an answer to open its note.",
  n1: "N1 · Lens note with the new line under the old one",
  n1Pick:
    "One option, as the plan sets the layout. A line shows as changed, still holds or settled. Try: go back, then open Then and now.",
  title: "Then and now",
  hint: "Your old answers next to your new ones",
  me: "Me",
  profile: "At a glance",
  profileLines: "What we know",
  profileText: "I do my best work with a small team and a clear morning.",
  lenses: { values: "Values and strengths", mindset: "Mindset", now: "Now" },
  states: { said: "you said", changed: "changed", holds: "still holds", settled: "settled" },
  before: (date: string, text: string) => `Before: ${date} “${text}”`,
  emptyTitle: "No changed answers yet",
  emptyBody: "When a new answer changes an old one, both show here.",
  lastSync: "9:40",
};

const HISTORY: LensLine[] = [
  {
    id: "team",
    lens: "values",
    lines: [
      { date: "2026-02-03", text: "I hate managing people.", state: "said" },
      { date: "2026-12-14", text: "I liked leading the team this month.", state: "changed" },
    ],
  },
  {
    id: "honesty",
    lens: "values",
    lines: [
      { date: "2021-10-02", text: "Honesty comes before being liked.", state: "said" },
      { date: "2023-10-20", text: "I would still pick honest over nice.", state: "holds" },
      { date: "2026-11-08", text: "Yes. I say the hard thing sooner now.", state: "settled" },
    ],
  },
  {
    id: "craft",
    lens: "values",
    lines: [
      { date: "2025-05-18", text: "I want my work to be useful to someone I know.", state: "said" },
      { date: "2026-11-08", text: "It still has to help a real person.", state: "holds" },
    ],
  },
  {
    id: "help",
    lens: "values",
    lines: [{ date: "2026-12-14", text: "People come to me to calm a room.", state: "said" }],
  },
  {
    id: "busy",
    lens: "mindset",
    lines: [
      { date: "2025-03-04", text: "I only feel useful when I'm busy.", state: "said" },
      { date: "2026-01-22", text: "A slow day still makes me nervous.", state: "changed" },
      { date: "2026-12-03", text: "A quiet day can be a good day.", state: "changed" },
    ],
  },
  {
    id: "home",
    lens: "now",
    lines: [
      { date: "2026-03-09", text: "The flat feels too small for the two of us.", state: "said" },
      {
        date: "2026-10-27",
        text: "Since we moved the desk out, home feels like a place to rest.",
        state: "changed",
      },
    ],
  },
];

const FULL_DATE = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

export function fullDate(iso: string): string {
  return FULL_DATE.format(new Date(`${iso}T00:00:00Z`));
}

function lastDate({ lines }: LensLine): string {
  return lines[lines.length - 1]!.date;
}

export function lensLines(lens: LensName, withLater: boolean): LensLine[] {
  return HISTORY.filter((line) => line.lens === lens)
    .map((line): LensLine => (withLater ? line : { ...line, lines: [line.lines[0]] }))
    .sort((a, b) => lastDate(b).localeCompare(lastDate(a)));
}

export function changedPairs(): ChangedPair[] {
  return HISTORY.flatMap(({ id, lens, lines }) =>
    lines.flatMap((now, i) => {
      const before = lines[i - 1];
      return before && now.state === "changed" ? [{ id: `${id}-${i}`, lens, before, now }] : [];
    }),
  ).sort((a, b) => b.now.date.localeCompare(a.now.date));
}
