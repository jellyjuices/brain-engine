import { writeNote } from "../core/files.ts";
import { goalAt, goalLink, isGoal } from "../core/goal-note.ts";
import { changeFiles } from "../core/log.ts";
import { areasOf, titleOf, type Note } from "../core/notes.ts";
import { relationWords } from "../core/relations.ts";
import { relationLinesIn, relationsIn, type Relation } from "../../shared/relations/index.ts";
import { appendToSection } from "../../shared/line/index.ts";
import type { GoalTie, GoalTieKind } from "../../shared/todos/index.ts";

export const TIE_KINDS = ["related", "blockedBy", "blocking", "none"] as const;
type TieChoice = (typeof TIE_KINDS)[number];

const RELATED_HEADING = "# Related";
const BLOCKED_BY = "blocked by";
const MIRROR: Record<TieChoice, TieChoice> = { related: "related", blockedBy: "blocking", blocking: "blockedBy", none: "none" };
const WORDS: Record<TieChoice, string> = { related: "Related to", blockedBy: "Blocked by", blocking: "Blocking", none: "Removed the link to" };

const saysBlocked = (r: Relation) => r.role?.toLowerCase() === BLOCKED_BY;

const otherWords = (r: Relation) => relationWords(saysBlocked(r) ? { time: r.time } : r);

const tieTo = (goal: Note, kind: GoalTieKind, role?: string): GoalTie => ({ path: goal.path, title: titleOf(goal), areas: areasOf(goal), kind, ...(role && { role }) });

export function goalTies(notes: Note[], goal: Note): GoalTie[] {
  const others = new Map(notes.filter((n) => isGoal(n) && n.path !== goal.path).map((n) => [n.path, n]));
  const own = relationsIn(goal).filter((r) => others.has(r.to));
  const incoming = [...others.values()].flatMap(relationsIn).filter((r) => r.to === goal.path);
  const kinds = new Map<string, GoalTieKind>();
  for (const r of own) kinds.set(r.to, "related");
  for (const r of incoming) kinds.set(r.from, "related");
  for (const r of incoming.filter(saysBlocked)) kinds.set(r.from, "blocking");
  for (const r of own.filter(saysBlocked)) kinds.set(r.to, "blockedBy");
  const roles = new Map([...incoming.map((r) => [r.from, otherWords(r)] as const), ...own.map((r) => [r.to, otherWords(r)] as const)].filter(([, words]) => words));
  return [...kinds].map(([path, kind]) => tieTo(others.get(path)!, kind, roles.get(path))).sort((a, b) => a.title.localeCompare(b.title));
}

function isKept(relation: Relation, kind: TieChoice): boolean {
  if (kind === "related") return !saysBlocked(relation);
  return kind === "blockedBy" && saysBlocked(relation);
}

export function withoutLines(body: string, gone: ReadonlySet<number>): string {
  const lines = body.split("\n");
  const isBlank = (i: number) => lines[i]?.trim() === "";
  return lines.filter((_, i) => !gone.has(i) && !(gone.has(i - 1) && isBlank(i) && isBlank(i - 2))).join("\n");
}

interface Side {
  note: Note;
  body: string;
  says: boolean;
}

function sideOf(note: Note, other: Note, kind: TieChoice): Side {
  const lines = relationLinesIn(note).filter((l) => l.relation.to === other.path);
  const gone = new Set(lines.filter((l) => !isKept(l.relation, kind)).map((l) => l.at));
  return { note, body: gone.size ? withoutLines(note.body, gone) : note.body, says: gone.size < lines.length };
}

export function withTie(body: string, from: string, other: Note, role?: string): string {
  return appendToSection(body, RELATED_HEADING, [`- ${goalLink(from, other)}`, role].filter(Boolean).join(" · "));
}

function addTie(side: Side, other: Note, role?: string): void {
  side.body = withTie(side.body, side.note.path, other, role);
}

export function setGoalTie(root: string, path: string, to: string, kind: TieChoice): { path: string; to: string; kind: TieChoice; line: string } {
  if (path === to) throw new Error("A goal cannot link to itself.");
  const goal = goalAt(root, path);
  const other = goalAt(root, to);
  const mine = sideOf(goal, other, kind);
  const theirs = sideOf(other, goal, MIRROR[kind]);
  if (kind !== "none" && !mine.says && !theirs.says) {
    if (kind === "blocking") addTie(theirs, goal, BLOCKED_BY);
    else addTie(mine, other, kind === "blockedBy" ? BLOCKED_BY : undefined);
  }
  const changed = [mine, theirs].filter((s) => s.body !== s.note.body);
  if (!changed.length) return { path, to, kind, line: `No change to ${titleOf(goal)}` };
  changeFiles(root, changed.map((s) => s.note.path), `goal link: ${path} ${WORDS[kind].toLowerCase()} ${to}`, () => {
    for (const { note, body } of changed) writeNote(root, note.path, note.meta, body);
  });
  return { path, to, kind, line: `${WORDS[kind]} ${titleOf(other)} · undo` };
}
