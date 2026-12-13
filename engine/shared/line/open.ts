import { NOTES_HEADING, sectionRange } from "./sections.ts";
import { SEP } from "./tokens.ts";

export interface OpenLine {
  line: string;
  date: string;
  text: string;
}

const OPEN_RE = /^- (\d{4}-\d{2}-\d{2}) · open · (.+)$/u;

export function parseOpenLine(line: string): OpenLine | undefined {
  const match = line.match(OPEN_RE);
  if (!match) return undefined;
  const rest = match[2] ?? "";
  const idx = rest.indexOf(SEP);
  const text = idx === -1 ? rest : rest.slice(0, idx);
  return { line, date: match[1]!, text };
}

export function openLinesIn(body: string): OpenLine[] {
  const lines = body.split("\n");
  const range = sectionRange(lines, NOTES_HEADING);
  if (!range) return [];
  const out: OpenLine[] = [];
  for (let i = range[0] + 1; i < range[1]; i++) {
    const line = lines[i];
    if (!line) continue;
    const parsed = parseOpenLine(line);
    if (parsed) out.push(parsed);
  }
  return out;
}

export function closedLine(line: string, date: string): string | undefined {
  const parsed = parseOpenLine(line);
  if (!parsed) return undefined;
  const rest = line.slice(parsed.line.indexOf(" · open · ") + 10);
  const idx = rest.indexOf(SEP);
  const text = idx === -1 ? rest : rest.slice(0, idx);
  const suffix = idx === -1 ? "" : rest.slice(idx);
  return `- ${parsed.date} · done ${date} · ${text}${suffix}`;
}
