import { resolveLink } from "../links/index.ts";
import { sectionRange } from "../line/index.ts";

export interface Relation {
  from: string;
  to: string;
  role?: string;
  heading: string;
  time?: string;
}

export interface RelationParts {
  name: string;
  link: string;
  role?: string;
  time?: string;
}

const RELATION_HEADINGS = ["# People", "# Groups", "# Projects", "# Places", "# Things", "# Topics", "# Goals", "# Decisions", "# Related"];

const HEADING_OF_TYPE: Record<string, string> = { Person: "# People", Group: "# Groups", Project: "# Projects", Place: "# Places", Thing: "# Things", Topic: "# Topics", Goal: "# Goals", Decision: "# Decisions" };

const LINE = /^-\s+\[([^\]]*)\]\(([^)\s]+)\)\s*(?:·(.*))?$/;

export function headingForType(type: string | undefined): string {
  return HEADING_OF_TYPE[type ?? ""] ?? "# Related";
}

export function relationParts(line: string): RelationParts | null {
  const match = line.trim().match(LINE);
  if (!match) return null;
  const [role, time] = (match[3] ?? "").split("·").map((part) => part.trim()).filter(Boolean);
  return { name: match[1]!.trim(), link: match[2]!, ...(role && { role }), ...(time && { time }) };
}

export function parseRelationLine(from: string, heading: string, line: string): Relation | null {
  const parts = relationParts(line);
  const to = parts && resolveLink(from, parts.link);
  if (!to) return null;
  const { role, time } = parts;
  return { from, to, heading: heading.slice(2), ...(role && { role }), ...(time && { time }) };
}

export function relationsIn(note: { path: string; body: string }): Relation[] {
  const lines = note.body.split("\n");
  return RELATION_HEADINGS.flatMap((heading) => {
    const [start, end] = sectionRange(lines, heading) ?? [0, 0];
    return lines.slice(start, end).flatMap((line) => parseRelationLine(note.path, heading, line) ?? []);
  });
}
