import { today } from "../core/notes.ts";
import { type LensLine, type LineState, lensLines, readLookBack } from "./look-back.ts";
import { listThreads } from "./threads.ts";

const DAY_MS = 86_400_000;
const LONG_LENSES = ["values", "story", "identity"];

export const WAIT_DAYS: Record<string, number> = {
  now: 182,
  day: 182,
  people: 365,
  wellbeing: 365,
  mindset: 365,
  future: 365,
  values: 730,
  story: 730,
  identity: 730,
};

function isBlocked(line: LensLine, lens: string, s: LineState | undefined): boolean {
  if (s?.settled || line.text.includes(" · hard")) return true;
  return LONG_LENSES.includes(lens) && (s?.held ?? 0) >= 1;
}

function isReady(line: LensLine, lens: string, s: LineState | undefined, now: number): boolean {
  const held = s?.held ?? 0;
  if (isBlocked(line, lens, s)) return false;
  const start = Date.parse(s?.looked ?? line.date);
  return (now - start) / DAY_MS >= WAIT_DAYS[lens] * 2 ** held;
}

export function yearlyLines(root: string): (LensLine & { lens: string })[] {
  const now = Date.parse(today());
  const state = readLookBack(root).lines;
  return Object.keys(WAIT_DAYS).flatMap((lens) =>
    lensLines(root, lens)
      .filter((l) => isReady(l, lens, state[l.id], now))
      .map((l) => ({ ...l, lens })),
  );
}

export function lookBackList(root: string) {
  return {
    threads: listThreads(root, { status: "open" }).filter((t) => t.revisits),
    lines: yearlyLines(root),
  };
}
