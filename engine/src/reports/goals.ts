import { addDays, areasOf, descOf, extractLinks, folderOf, slugOf, str, titleOf, today, typeOf, DIRS, type Note } from "../core/notes.ts";
import { parentSlug } from "../core/schema-kinds.ts";
import { decisionsUnder } from "./decisions.ts";
import { goalLinks, sectionText } from "./goal-links.ts";
import { fieldsOf, NOTES_HEADING, parseTodoLine, sectionRange } from "../../shared/line/index.ts";
import { TARGETS_HEADING, todoOrder, type GoalRef, type GoalStep, type GoalSummary, type GoalView, type GoalWin } from "../../shared/todos/index.ts";
import { relationsIn } from "../core/relations.ts";
import { allLoops, type Loop } from "../todos/todos.ts";
import { ref } from "../todos/day-list.ts";
import { byGoalOrder } from "../todos/goal-order.ts";
import { goalTies } from "../todos/goal-ties.ts";
import { isGoal } from "../core/goal-note.ts";
import { goalStops } from "../core/goal-state.ts";

const RECENT_DAYS = 30;

const percentOf = (done: number, total: number) => (total ? Math.round((100 * done) / total) : 0);
const live = (n: Note) => folderOf(n) !== DIRS.archive;

export function targetsOf(n: Note): GoalStep[] {
  const lines = n.body.split("\n");
  const range = sectionRange(lines, TARGETS_HEADING);
  if (!range) return [];
  const out: GoalStep[] = [];
  for (const line of lines.slice(range[0], range[1])) {
    const parsed = parseTodoLine(line);
    if (!parsed) continue;
    const f = fieldsOf(parsed);
    if (f.dropped) continue;
    out.push({ text: f.text, done: f.done, ...(f.doneAt && { doneAt: f.doneAt }), ...(f.due && { due: f.due }), path: n.path, goal: n.path });
  }
  return out;
}

type ProjectLinks = Map<string, Set<string>>;

function goalProject(goals: ReadonlySet<string>, projects: ReadonlySet<string>, from: string, to: string): [string, string] | undefined {
  if (goals.has(from) && projects.has(to)) return [from, to];
  return projects.has(from) && goals.has(to) ? [to, from] : undefined;
}

function projectLinks(notes: Note[]): ProjectLinks {
  const goals = new Set(notes.filter(isGoal).map((n) => n.path));
  const projects = new Set(notes.filter((n) => typeOf(n) === "Project" && live(n)).map((n) => n.path));
  const out: ProjectLinks = new Map();
  const pairs = notes.flatMap((n) => relationsIn(n).map((r) => goalProject(goals, projects, r.from, r.to))).filter((p) => p !== undefined);
  for (const [goal, project] of pairs) out.set(goal, (out.get(goal) ?? new Set()).add(project));
  return out;
}

interface Scope {
  notes: Note[];
  links: ProjectLinks;
  loops: Loop[];
  subs: Map<string, Note[]>;
}

function subgoalMap(notes: Note[]): Map<string, Note[]> {
  const out = new Map<string, Note[]>();
  for (const n of notes) {
    const parent = isGoal(n) && live(n) ? parentSlug(n) : undefined;
    if (parent) out.set(parent, [...(out.get(parent) ?? []), n]);
  }
  for (const list of out.values()) list.sort(byGoalOrder);
  return out;
}

const scopeOf = (notes: Note[]): Scope => ({ notes, links: projectLinks(notes), loops: allLoops(notes), subs: subgoalMap(notes) });

function stepOf(l: Loop, goal: string): GoalStep {
  return { text: l.text, done: l.done, ...(l.doneAt && { doneAt: l.doneAt }), ...(l.due && { due: l.due }), ...(l.every && { every: l.every }), ...(l.priority && { priority: l.priority }), path: l.path, goal, ref: ref(l.path, l.text) };
}

function stepsOf(s: Scope, goal: string): GoalStep[] {
  const projects = s.links.get(goal);
  const out: GoalStep[] = [];
  for (const l of s.loops) {
    const mine = l.path === goal || projects?.has(l.path) || l.toward?.some((v) => extractLinks(l.path, v).includes(goal));
    if (l.dropped || !mine) continue;
    out.push(stepOf(l, goal));
  }
  return out;
}

const uniq = (steps: GoalStep[]) => [...new Map(steps.map((s) => [`${s.path}\n${s.text}`, s])).values()];

const byDate = (a: { date?: string }, b: { date?: string }) => (b.date ?? "").localeCompare(a.date ?? "");

function winsOf(targets: GoalStep[], toward: GoalStep[]): GoalWin[] {
  const wins = [
    ...targets.filter((s) => s.done).map((s): GoalWin => ({ ...(s.doneAt && { date: s.doneAt }), text: s.text, kind: "target", path: s.path, goal: s.goal })),
    ...toward.filter((s) => s.done).map((s): GoalWin => ({ ...(s.doneAt && { date: s.doneAt }), text: s.text, kind: "todo", path: s.path, goal: s.goal })),
  ];
  return wins.sort(byDate);
}

function nextOf(targets: GoalStep[], toward: GoalStep[]): GoalStep | undefined {
  const open = toward.filter((s) => !s.done).sort(todoOrder("all", today()));
  return open[0] ?? targets.find((s) => !s.done);
}

interface Own {
  note: Note;
  targets: GoalStep[];
  toward: GoalStep[];
}

interface Progress {
  own: Own;
  parts: Own[];
  targets: GoalStep[];
  toward: GoalStep[];
  wins: GoalWin[];
}

const ownOf = (s: Scope, n: Note): Own => ({ note: n, targets: targetsOf(n), toward: stepsOf(s, n.path) });
const tally = (parts: Own[]) => {
  const steps = [...uniq(parts.flatMap((p) => p.targets)), ...uniq(parts.flatMap((p) => p.toward))];
  const done = steps.filter((s) => s.done).length;
  return { done, total: steps.length, percent: percentOf(done, steps.length) };
};

function goalRef(n: Note, parts: Own[]): GoalRef {
  return { path: n.path, title: titleOf(n), status: str(n.meta.status) ?? "active", areas: areasOf(n), ...tally(parts) };
}

function progressOf(s: Scope, n: Note): Progress {
  const own = ownOf(s, n);
  const parts = [own, ...(s.subs.get(slugOf(n)) ?? []).map((sub) => ownOf(s, sub))];
  const targets = uniq(parts.flatMap((p) => p.targets));
  const toward = uniq(parts.flatMap((p) => p.toward));
  return { own, parts, targets, toward, wins: winsOf(targets, toward) };
}

function summaryOf(s: Scope, n: Note, p: Progress): GoalSummary {
  const since = addDays(today(), -RECENT_DAYS);
  const next = nextOf(p.own.targets, p.own.toward) ?? nextOf(p.targets, p.toward);
  return {
    ...goalRef(n, p.parts),
    ...goalStops(n),
    recent: p.wins.filter((w) => w.date && w.date >= since).length,
    ...(next && { next }),
    subgoals: p.parts.slice(1).map((sub) => goalRef(sub.note, [sub])),
    decisions: decisionsUnder(s.notes, n.path),
  };
}

export function goalView(notes: Note[], path: string): GoalView | undefined {
  const n = notes.find((x) => x.path === path && isGoal(x));
  if (!n) return undefined;
  const s = scopeOf(notes);
  const p = progressOf(s, n);
  const summary = summaryOf(s, n, p);
  const parent = parentSlug(n);
  const ties = goalTies(notes, n);
  const shown = new Set([n.path, ...[...summary.subgoals, ...summary.decisions, ...ties].map((x) => x.path)]);
  return {
    ...summary,
    description: descOf(n),
    why: str(n.meta.why) ?? sectionText(n, "# Why"),
    ...(parent && { parent: `goals/${parent}.md` }),
    ties,
    targets: p.targets,
    toward: p.toward,
    wins: p.wins,
    ...goalLinks(notes, n, shown),
    notes: sectionText(n, NOTES_HEADING),
  };
}

export function goalList(notes: Note[]): GoalSummary[] {
  const s = scopeOf(notes);
  return notes
    .filter((n) => isGoal(n) && live(n) && !parentSlug(n))
    .sort(byGoalOrder)
    .map((n) => summaryOf(s, n, progressOf(s, n)));
}
