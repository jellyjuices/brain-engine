import { resolveLink } from "../../shared/links/index.ts";
import { sectionRange } from "../../shared/line/index.ts";
import { relationsOf } from "./index-links.ts";
import { extractLinks, type Note } from "./notes.ts";
import { parseRelationLine } from "../../shared/relations/index.ts";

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

const LINK_PART = /· (?:with|re|toward|from) (\[[^\]]*\]\([^)\s]+\))/g;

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

const LEADING_LINK_PART = new RegExp(` ${LINK_PART.source}`, "g");
const MD_LINK = /\[([^\]]*)\]\(([^)\s]+)\)/g;

function pointsAt(notePath: string, link: string, target: string): boolean {
  const href = /\(([^)\s]+)\)/.exec(link)?.[1];
  return href !== undefined && resolveLink(notePath, href) === target;
}

export function unlinkLine(line: string, kind: ReferenceKind, notePath: string, target: string): string | null {
  if (kind === "relation") return null;
  const to = withMd(target);
  const withoutParts = kind === "link" ? line.replace(LEADING_LINK_PART, (all, link: string) => (pointsAt(notePath, link, to) ? "" : all)) : line;
  return withoutParts.replace(MD_LINK, (all, words: string) => (pointsAt(notePath, all, to) ? words : all));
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
