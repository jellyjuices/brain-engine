import type { FindHit } from "../../src/core/search.ts";
import type { Card } from "../../src/reports/card.ts";

export interface DigestLine {
  path: string;
  line: number;
  date: string;
  origin: string;
}

export function buildDigest(hits: FindHit[], card: Card | undefined): DigestLine[] {
  const withDate = hits
    .filter((h) => h.date !== null)
    .map((h) => ({
      path: h.path,
      line: h.line,
      date: h.date as string,
      origin: h.type ?? h.kind,
    }));
  withDate.sort((a, b) => (a.date > b.date ? -1 : 1));
  return withDate.slice(0, 8);
}
