import { namesOf, type SortSubject } from "../../shared/sort/index.ts";
import type { Note } from "../core/notes.ts";
import { sortHits } from "../sort/hits.ts";
import { NEW, type NewFields } from "./new-subject.ts";
import { openSubjects } from "./subjects.ts";

const bare = (name: string) =>
  name
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase()
    .replace(/^(my|the)\s+/, "");

const onlyOne = (paths: readonly string[]) => (new Set(paths).size === 1 ? paths[0] : undefined);

const byName = (open: readonly SortSubject[], name: string) => onlyOne(open.filter((s) => namesOf(s).includes(name)).map((s) => s.path));

async function bySearch(root: string, open: readonly SortSubject[], name: string): Promise<string | undefined> {
  const real = new Set(open.map((s) => s.path));
  const hits = await sortHits(root, name, null);
  return onlyOne(hits.filter((h) => h.tier === 0 && real.has(h.entry.subject)).map((h) => h.entry.subject));
}

export interface Reused<T> {
  items: T[];
  paths: string[];
}

/**
 * Files a proposed new subject into the subject the brain already has, when one name points at exactly one.
 * It checks the subject names first (with "mother", "dad" and the like for the owner's family), then search.
 */
export async function reuseSubjects<T extends NewFields>(root: string, notes: readonly Note[], items: readonly T[]): Promise<Reused<T>> {
  const open = openSubjects(notes);
  const found = new Map<string, Promise<string | undefined>>();
  const lookup = (name: string) => byName(open, name) ?? bySearch(root, open, name);
  const find = (name: string) => found.get(name) ?? found.set(name, Promise.resolve(lookup(name))).get(name)!;
  const paths: string[] = [];
  const out = await Promise.all(
    items.map(async (item) => {
      if (item.into !== NEW || !item.new_name) return item;
      const path = await find(bare(item.new_name));
      if (!path) return item;
      paths.push(path);
      return { ...item, into: path };
    }),
  );
  return { items: out, paths };
}
