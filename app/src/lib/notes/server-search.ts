import type { LocalHit } from "./search.ts";
import type { Card } from "./card-types.ts";

export interface AskLine {
  path: string;
  line: number;
  date?: string;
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

type LineWords = Partial<Record<"title" | "type" | "date" | "text", string>>;

function wordsOf(line: Record<string, unknown>): LineWords {
  return Object.fromEntries(Object.entries(line).filter(([, value]) => typeof value === "string"));
}

function toAskLine(line: Record<string, unknown>, hits: LocalHit[]): AskLine | null {
  const hit = hits.find((h) => h.path === line.path);
  const known: LineWords = { title: hit?.title, type: hit?.type, text: hit?.snippet };
  const { title, type, date, text = "" } = { ...known, ...wordsOf(line) };
  if (title === undefined) return null;
  return {
    path: String(line.path),
    line: Number(line.line),
    ...(date && { date }),
    text: text.replace(/\s+/g, " ").trim(),
    title,
    ...(type && { type }),
  };
}

export function fromAsk(q: string, data: unknown): RemoteSearch {
  const d = data as { card?: Card; lines?: unknown; hits?: unknown };
  const hits = toHits(d.hits);
  const list = Array.isArray(d.lines) ? (d.lines as Record<string, unknown>[]) : [];
  return { q, card: d.card, hits, lines: list.flatMap((line) => toAskLine(line, hits) ?? []) };
}
