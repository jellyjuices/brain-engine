export interface DigestLine {
  path: string;
  line: number;
  date: string | null;
  origin: string;
  title: string;
  type?: string;
  heading?: string;
  text: string;
}

export function buildDigest(groups: readonly (readonly DigestLine[])[], limit: number): DigestLine[] {
  const byPlace = new Map<string, DigestLine>();
  for (const line of groups.flat()) {
    const place = `${line.path}:${line.line}`;
    if (!byPlace.has(place)) byPlace.set(place, line);
  }
  return [...byPlace.values()].slice(0, limit);
}
