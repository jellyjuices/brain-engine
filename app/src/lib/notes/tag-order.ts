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

export function knownTags(notes: readonly { tags: string[] }[]): string[] {
  return [...new Set(notes.flatMap((n) => n.tags))].sort((a, b) => a.localeCompare(b));
}
