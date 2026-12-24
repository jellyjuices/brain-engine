import { DIRS, folderOf, summary, titleOf, typeOf, type Note, type Summary } from "../core/notes.ts";
import { live } from "../todos/todos.ts";
import { relationsOf, todosNaming } from "../core/index-links.ts";
import type { CardNote, CardRelation } from "../../shared/card/index.ts";
import { shownKinWord } from "../../shared/kin/index.ts";

export interface CardScope {
  root: string;
  n: Note;
  byPath: Map<string, Note>;
  linking: Note[];
  close: Note[];
}

export const notArchived = (n: Note) => folderOf(n) !== DIRS.archive;

export const cardNote = (n: Note): CardNote => ({ path: n.path, title: titleOf(n), type: typeOf(n), body: n.body });

export function namingNotes({ root, n, byPath }: CardScope): Note[] {
  const paths = new Set(todosNaming(root, n.path, { done: false }).map((t) => t.path));
  return [...paths].flatMap((path) => {
    const holder = byPath.get(path);
    return holder && live(holder) ? [holder] : [];
  });
}

type Rel = { heading: string; role?: string; time?: string };

function relation(direction: "out" | "in", path: string, r: Rel, byPath: Map<string, Note>): CardRelation {
  const note = byPath.get(path);
  return { direction, path, title: note ? titleOf(note) : path, heading: r.heading, ...(r.role && { role: shownKinWord(direction, r.role, note?.meta.pronouns) }), ...(r.time && { time: r.time }) };
}

export function cardRelations({ root, n, byPath }: CardScope): CardRelation[] {
  const rels = relationsOf(root, n.path);
  return [...rels.out.map((r) => relation("out", r.to, r, byPath)), ...rels.in.map((r) => relation("in", r.from, r, byPath))];
}

export function cardRelated({ n, byPath, linking, close }: CardScope, skip: Set<string>): Summary[] {
  const events = close.filter((x) => typeOf(x) === "Event");
  const paths = [...n.links, ...linking.map((x) => x.path), ...events.flatMap((e) => e.links)];
  const related: Summary[] = [];
  for (const path of paths) {
    const note = byPath.get(path);
    if (!note || skip.has(path) || !notArchived(note)) continue;
    skip.add(path);
    related.push(summary(note));
  }
  return related;
}
