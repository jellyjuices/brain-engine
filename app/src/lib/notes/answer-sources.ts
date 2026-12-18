import type { AskLine } from "./server-search.ts";

export function answerSources(cites: string[], lines: AskLine[]): AskLine[] | null {
  const byCite = new Map(lines.map((l) => [`${l.path}:${l.line}`, l]));
  const sources: AskLine[] = [];
  for (const cite of new Set(cites)) {
    const found = byCite.get(cite);
    if (!found) return null;
    sources.push(found);
  }
  return sources;
}
