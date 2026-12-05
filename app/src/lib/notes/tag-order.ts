import { tagsInBody } from "@shared/tags/index.ts";

export interface TagRow {
  tag: string;
  picked: boolean;
}

export function tagRows(
  all: readonly string[],
  picked: ReadonlySet<string>,
  query: string,
): TagRow[] {
  const q = query.trim().toLowerCase();
  const rows = all
    .filter((tag) => !q || tag.toLowerCase().includes(q))
    .map((tag) => ({ tag, picked: picked.has(tag) }));
  if (q) return rows;
  return [...rows.filter((r) => r.picked), ...rows.filter((r) => !r.picked)];
}

export function canAddTag(all: readonly string[], query: string): boolean {
  const q = query.trim().toLowerCase();
  return !!q && !all.some((tag) => tag.toLowerCase() === q);
}

export function tagChange(
  had: readonly string[],
  picked: readonly string[],
): { add: string[]; remove: string[] } {
  const hadSet = new Set(had.map((t) => t.toLowerCase()));
  const pickedSet = new Set(picked.map((t) => t.toLowerCase()));
  const add = picked.filter((t) => !hadSet.has(t.toLowerCase()));
  const remove = had.filter((t) => !pickedSet.has(t.toLowerCase()));
  return { add, remove };
}

export function knownTags(notes: readonly { tags: string[]; body: string }[]): string[] {
  const seen = new Map<string, string>();
  for (const n of notes) {
    for (const t of n.tags) {
      const slug = t.toLowerCase();
      if (!seen.has(slug)) seen.set(slug, t);
    }
    for (const t of tagsInBody(n.body)) {
      const slug = t.slug;
      if (!seen.has(slug)) seen.set(slug, t.word);
    }
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b));
}
