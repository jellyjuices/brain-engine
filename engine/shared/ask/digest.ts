interface DatedHit {
  path: string;
  line: number;
  date: string | null;
  type?: string | null;
  kind: string;
}

export interface DigestLine {
  path: string;
  line: number;
  date: string;
  origin: string;
}

export function buildDigest(hits: DatedHit[], _card?: unknown): DigestLine[] {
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
