import { sectionRange } from "../../shared/line/index.ts";
import { relationsOf } from "./index-links.ts";
import { extractLinks, type Note } from "./notes.ts";
import { parseRelationLine } from "./relations.ts";

export type ReferenceKind = "relation" | "link" | "inline";

export interface Reference {
  path: string;
  line: string;
  kind: ReferenceKind;
}

export interface ReferencesResult {
  path: string;
  total: number;
  counts: Record<ReferenceKind, number>;
  refs: Reference[];
}

const LINK_PART = /\u00b7 (?:with|re|toward|from) (\[[^\]]*\]\([^)\s]+\))/g;

function withMd(path: string): string {
  return path.endsWith(".md") ? path : `${path}.md`;
}

function relationLines(note: Note, heading: string, target: string): number[] {
  const lines = note.body.split("\n");
  const range = sectionRange(lines, `# ${heading}`);
  if (!range) return [];
  const hits: number[] = [];
  for (let i = range[0]; i < range[1]; i++) {
    if (parseRelationLine(note.path, `# ${heading}`, lines[i]!)?.to === target) hits.push(i);
  }
  return hits;
}

function kindOf(note: Note, line: string, target: string): ReferenceKind | null {
  const parts = [...line.matchAll(LINK_PART)].flatMap((m) => extractLinks(note.path, m[1]!));
  if (parts.includes(target)) return "link";
  return extractLinks(note.path, line).includes(target) ? "inline" : null;
}

export function unlinkLine(line: string, kind: ReferenceKind, notePath: string, target: string): string {
  if (kind === "relation") return "";
  const targetMd = withMd(target);
  if (kind === "link") {
    return line.replace(new RegExp(`\\u00b7 (?:with|re|toward|from) \\[[^\\]]*\\]\\([^)\\s]*${targetMd.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\)`), "").trim();
  }
  const linkRe = new RegExp(`\\[[^\\]]*\\]\\(${targetMd.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\)`, "g");
  return line.replace(linkRe, (match) => {
    const bracketEnd = match.indexOf("]");
    return match.slice(1, bracketEnd);
  });
}

export function referencesTo(root: string, notes: Note[], path: string): ReferencesResult {
  const target = withMd(path);
  const relations = new Map<string, Set<number>>();
  for (const rel of relationsOf(root, target).in) {
    const note = notes.find((n) => n.path === rel.from);
    if (!note) continue;
    const hits = relations.get(note.path) ?? new Set<number>();
    for (const i of relationLines(note, rel.heading, target)) hits.add(i);
    relations.set(note.path, hits);
  }
  const refs: Reference[] = [];
  const others = notes
    .filter((n) => n.path !== target)
    .sort((a, b) => a.path.localeCompare(b.path));
  for (const note of others) {
    const relHits = relations.get(note.path);
    note.body.split("\n").forEach((line, i) => {
      const kind = relHits?.has(i) ? "relation" : kindOf(note, line, target);
      if (kind) refs.push({ path: note.path, line, kind });
    });
  }
  const counts = { relation: 0, link: 0, inline: 0 };
  for (const r of refs) counts[r.kind]++;
  return { path: target, total: refs.length, counts, refs };
}
