import type { CardRelation, CardSummary } from "./card-types.ts";
import { relationsIn, type Relation } from "@shared/relations/index.ts";
import { shownKinWord } from "@shared/kin/index.ts";
import { extractLinks, folderOf, isArchived, slugOf, type StoredNote } from "./model.ts";

export type CardScope = {
  n: StoredNote;
  byPath: Map<string, StoredNote>;
  live: StoredNote[];
  linking: StoredNote[];
  close: StoredNote[];
};

export function cardSummary(n: StoredNote): CardSummary {
  return {
    path: n.path,
    title: n.title,
    ...(n.type && { type: n.type }),
    description: n.description,
  };
}

function relation(
  direction: "out" | "in",
  path: string,
  r: Relation,
  byPath: Map<string, StoredNote>,
): CardRelation {
  return {
    direction,
    path,
    title: byPath.get(path)?.title ?? slugOf(path),
    heading: r.heading,
    ...(r.role && { role: shownKinWord(direction, r.role, byPath.get(path)?.meta.pronouns) }),
    ...(r.time && { time: r.time }),
  };
}

export function cardRelations({ n, byPath, live }: CardScope): CardRelation[] {
  const inn = live
    .filter((x) => x.path !== n.path)
    .flatMap((x) => relationsIn(x).filter((r) => r.to === n.path));
  return [
    ...relationsIn(n).map((r) => relation("out", r.to, r, byPath)),
    ...inn.map((r) => relation("in", r.from, r, byPath)),
  ];
}

function isRelatedNote(x: StoredNote | undefined, p: string, skip: Set<string>): x is StoredNote {
  return Boolean(x) && !skip.has(p) && !isArchived(x!) && folderOf(x!) !== "sources";
}

export function cardRelated(
  { n, byPath, linking, close }: CardScope,
  skip: Set<string>,
): CardSummary[] {
  const events = close.filter((x) => x.type === "Event");
  const paths = [
    ...extractLinks(n.path, n.body),
    ...linking.map((x) => x.path),
    ...events.flatMap((e) => extractLinks(e.path, e.body)),
  ];
  const related: CardSummary[] = [];
  for (const p of paths) {
    const x = byPath.get(p);
    if (!isRelatedNote(x, p, skip)) continue;
    skip.add(p);
    related.push(cardSummary(x));
  }
  return related;
}
