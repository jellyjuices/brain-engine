import { DIRS, folderOf, titleOf, typeOf, type Note } from "../core/notes.ts";
import { relationsIn, type Relation } from "../core/relations.ts";
import { sectionRange, SEP } from "../../shared/line/index.ts";
import type { GoalLink, GoalLinks } from "../../shared/todos/index.ts";

const GROUP_OF_TYPE: Record<string, keyof GoalLinks> = { Project: "projects", Person: "people", Group: "groups", Topic: "topics" };
const LEFT_OUT = new Set(["Area", "Capture", "Lens"]);
const HIDDEN_DIRS = new Set<string>([DIRS.archive, "sources"]);

const byTitle = (a: GoalLink, b: GoalLink) => a.title.localeCompare(b.title);

export function sectionText(n: Note, heading: string): string {
  const lines = n.body.split("\n");
  const range = sectionRange(lines, heading);
  return range ? lines.slice(range[0], range[1]).join("\n").trim() : "";
}

const wordsOf = ({ role, time }: Relation) => [role, time].filter(Boolean).join(SEP);

function rolesOf(notes: Note[], goal: Note): Map<string, string> {
  const out = new Map<string, string>();
  for (const r of relationsIn(goal)) if (r.role) out.set(r.to, wordsOf(r));
  for (const n of notes) for (const r of relationsIn(n)) if (r.to === goal.path && r.role && !out.has(n.path)) out.set(n.path, wordsOf(r));
  return out;
}

export function goalLinks(notes: Note[], goal: Note, shown: Set<string>): GoalLinks {
  const byPath = new Map(notes.map((n) => [n.path, n]));
  const roles = rolesOf(notes, goal);
  const paths = new Set([...goal.links, ...notes.filter((n) => n.links.includes(goal.path)).map((n) => n.path)]);
  const out: GoalLinks = { projects: [], people: [], groups: [], topics: [], related: [] };
  for (const path of paths) {
    const n = byPath.get(path);
    const type = n && typeOf(n);
    if (!n || shown.has(path) || HIDDEN_DIRS.has(folderOf(n)) || LEFT_OUT.has(type ?? "")) continue;
    const role = roles.get(path);
    out[GROUP_OF_TYPE[type ?? ""] ?? "related"].push({ path, title: titleOf(n), ...(type && { type }), ...(role && { role }) });
  }
  for (const list of Object.values(out)) list.sort(byTitle);
  return out;
}
