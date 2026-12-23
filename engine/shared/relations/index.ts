import { sectionRange } from "../line/index.ts";
import { extractLinks } from "../links/index.ts";

const RELATION_HEADINGS = [
  "# People",
  "# Groups",
  "# Projects",
  "# Places",
  "# Things",
  "# Topics",
  "# Goals",
  "# Decisions",
  "# Related",
];

const LINE = /^- \[([^\]]*)\]\(([^)\s]+)\)(.*)$/;

export interface Relation {
  from: string;
  to: string;
  role?: string;
  heading: string;
  time?: string;
}

export interface RelationWords {
  label: string;
  link: string;
  role?: string;
  time?: string;
}

interface RelationLine {
  at: number;
  relation: Relation;
}

export function splitRelationLine(line: string): RelationWords | null {
  const match = line.trim().match(LINE);
  if (!match) return null;
  const rest = match[3]!.trim();
  if (rest && !rest.startsWith("·")) return null;
  const [role, time] = rest
    .split("·")
    .map((x) => x.trim())
    .filter(Boolean);
  return { label: match[1]!, link: match[2]!, ...(role && { role }), ...(time && { time }) };
}

export function parseRelationLine(from: string, heading: string, line: string): Relation | null {
  const words = splitRelationLine(line);
  if (!words) return null;
  const { label, link, role, time } = words;
  const [to] = extractLinks(from, `[${label}](${link})`);
  if (!to) return null;
  return { from, to, heading: heading.slice(2), ...(role && { role }), ...(time && { time }) };
}

export function relationLinesIn(note: { path: string; body: string }): RelationLine[] {
  const lines = note.body.split("\n");
  const out: RelationLine[] = [];
  for (const heading of RELATION_HEADINGS) {
    const range = sectionRange(lines, heading);
    if (!range) continue;
    for (let i = range[0]; i < range[1]; i++) {
      const relation = parseRelationLine(note.path, heading, lines[i]!);
      if (relation) out.push({ at: i, relation });
    }
  }
  return out;
}

export function relationsIn(note: { path: string; body: string }): Relation[] {
  return relationLinesIn(note).map((l) => l.relation);
}
