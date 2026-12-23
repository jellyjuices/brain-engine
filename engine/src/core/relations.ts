import { extractLinks, type Note } from "./notes.ts";
import { sectionRange, SEP } from "../../shared/line/index.ts";

const RELATION_HEADINGS = ["# People", "# Groups", "# Projects", "# Places", "# Things", "# Topics", "# Goals", "# Decisions", "# Related"];

const HEADING_OF_TYPE: Record<string, string> = { Person: "# People", Group: "# Groups", Project: "# Projects", Place: "# Places", Thing: "# Things", Topic: "# Topics", Goal: "# Goals", Decision: "# Decisions" };

export const headingForType = (type: string | undefined): string => HEADING_OF_TYPE[type ?? ""] ?? "# Related";

export interface Relation {
  from: string;
  to: string;
  role?: string;
  heading: string;
  time?: string;
}

const LINE = /^- (\[[^\]]*\]\([^)\s]+\))(.*)$/;

export function parseRelationLine(from: string, heading: string, line: string): Relation | null {
  const match = line.trim().match(LINE);
  if (!match) return null;
  const [to] = extractLinks(from, match[1]);
  if (!to) return null;
  const rest = match[2].trim();
  if (rest && !rest.startsWith("·")) return null;
  const [role, time] = rest.split("·").map((x) => x.trim()).filter(Boolean);
  return { from, to, heading: heading.slice(2), ...(role && { role }), ...(time && { time }) };
}

export const relationWords = ({ role, time }: Pick<Relation, "role" | "time">): string => [role, time].filter(Boolean).join(SEP);

interface RelationLine {
  at: number;
  relation: Relation;
}

export function relationLinesIn(n: Note): RelationLine[] {
  const lines = n.body.split("\n");
  const out: RelationLine[] = [];
  for (const heading of RELATION_HEADINGS) {
    const range = sectionRange(lines, heading);
    if (!range) continue;
    for (let i = range[0]; i < range[1]; i++) {
      const relation = parseRelationLine(n.path, heading, lines[i]);
      if (relation) out.push({ at: i, relation });
    }
  }
  return out;
}

export const relationsIn = (n: Note): Relation[] => relationLinesIn(n).map((l) => l.relation);
