import type { LocalHit } from "./search.ts";
import type { Card } from "./card-types.ts";

export interface AskLine {
  path: string;
  line: number;
  date: string;
  text: string;
  title: string;
  type?: string;
}

export interface RemoteSearch {
  q: string;
  card?: Card;
  hits: LocalHit[];
  lines?: AskLine[];
}

function toHits(list: unknown): LocalHit[] {
  return (Array.isArray(list) ? (list as Record<string, unknown>[]) : []).map((x) => ({
    path: String(x.path),
    title: String(x.title ?? x.path),
    ...(typeof x.type === "string" && { type: x.type }),
    description: String(x.description ?? ""),
    snippet: typeof x.snippet === "string" ? x.snippet : "",
    score: Number(x.score ?? 0),
  }));
}

export function fromServerSearch(q: string, data: unknown): RemoteSearch {
  if (Array.isArray(data)) return { q, hits: toHits(data) };
  const d = data as { card?: Card; hits?: unknown };
  return { q, card: d.card, hits: toHits(d.hits) };
}

export function fromAsk(q: string, data: unknown): RemoteSearch {
  const d = data as { card?: Card; lines?: unknown; hits?: unknown };
  const hits = toHits(d.hits);
  const lines: AskLine[] = [];
  const linesList = Array.isArray(d.lines)
    ? (d.lines as { path?: unknown; line?: unknown; date?: unknown }[])
    : [];
  for (const line of linesList) {
    const hit = hits.find((h) => h.path === String(line.path));
    if (!hit) continue;
    const text = hit.snippet.replace(/\s+/g, " ").trim();
    lines.push({
      path: String(line.path),
      line: Number(line.line),
      date: String(line.date),
      text,
      title: hit.title,
      ...(hit.type && { type: hit.type }),
    });
  }
  return { q, card: d.card, hits, lines };
}
