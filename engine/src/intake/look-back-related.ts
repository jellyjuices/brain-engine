import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { today } from "../core/notes.ts";
import { type LensLine, lensLines, readLookBack } from "./look-back.ts";

const MIN_AGE_DAYS = 182;
const DAY_MS = 86_400_000;

export type RelatedLine = LensLine & { settled: boolean; shared: string[] };

const wordsOf = (text: string): Set<string> =>
  new Set(text.toLowerCase().match(/\p{L}{4,}/gu) ?? []);
const targetsOf = (text: string): Set<string> =>
  new Set([...text.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]));

function sharedWith(text: string, answer: string): string[] {
  const words = wordsOf(answer);
  const targets = targetsOf(answer);
  return [
    ...[...wordsOf(text)].filter((w) => words.has(w)),
    ...[...targetsOf(text)].filter((t) => targets.has(t)),
  ];
}

function ageDays(date: string, now: string): number {
  return (Date.parse(now) - Date.parse(date)) / DAY_MS;
}

export function relatedLines(root: string, slug: string, answer: string): RelatedLine[] {
  const now = today();
  const state = readLookBack(root).lines;
  return lensLines(root, slug)
    .filter((l) => !l.text.includes(" · hard") && ageDays(l.date, now) >= MIN_AGE_DAYS)
    .map((l) => ({
      ...l,
      settled: state[l.id]?.settled === true,
      shared: sharedWith(l.text, answer),
    }))
    .sort(
      (a, b) =>
        Number(b.shared.length > 0) - Number(a.shared.length > 0) || b.date.localeCompare(a.date),
    );
}

function lastIntakeDate(root: string, now: string): string | undefined {
  const dir = join(root, "me");
  if (!existsSync(dir)) return undefined;
  const dates = readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .flatMap((f) =>
      [...readFileSync(join(dir, f), "utf8").matchAll(/^## (\d{4}-\d{2}-\d{2})/gm)].map(
        (m) => m[1],
      ),
    )
    .filter((d) => d < now);
  return dates.sort().at(-1);
}

export function lookBackAllowed(root: string): boolean {
  const now = today();
  const { sessions } = readLookBack(root);
  if (sessions.includes(now)) return false;
  const last = lastIntakeDate(root, now);
  return !(last && sessions.includes(last));
}
