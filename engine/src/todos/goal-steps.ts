import { isGoal } from "../core/goal-note.ts";
import { DIRS, extractLinks, folderOf, typeOf, type Note } from "../core/notes.ts";
import { relationsIn } from "../../shared/relations/index.ts";
import { isDay, targetsIn, type GoalStep, type GoalTarget } from "../../shared/todos/index.ts";
import { ref } from "./day-list.ts";
import { allLoops, type Loop } from "./todos.ts";

const ONE_LINK = /^\[[^\]]*\]\([^)]*\)$/;

type ProjectLinks = Map<string, Set<string>>;

export interface StepSources {
  links: ProjectLinks;
  loops: Loop[];
}

export interface OwnSteps {
  note: Note;
  targets: GoalTarget[];
  toward: GoalStep[];
}

export const targetsOf = (n: Note): GoalTarget[] => targetsIn(n.body, n.path);

function goalProject(goals: ReadonlySet<string>, projects: ReadonlySet<string>, from: string, to: string): [string, string] | undefined {
  if (goals.has(from) && projects.has(to)) return [from, to];
  return projects.has(from) && goals.has(to) ? [to, from] : undefined;
}

function projectLinks(notes: Note[]): ProjectLinks {
  const goals = new Set(notes.filter(isGoal).map((n) => n.path));
  const projects = new Set(notes.filter((n) => typeOf(n) === "Project" && folderOf(n) !== DIRS.archive).map((n) => n.path));
  const out: ProjectLinks = new Map();
  const pairs = notes.flatMap((n) => relationsIn(n).map((r) => goalProject(goals, projects, r.from, r.to))).filter((p) => p !== undefined);
  for (const [goal, project] of pairs) out.set(goal, (out.get(goal) ?? new Set()).add(project));
  return out;
}

function namesOnlyPerson(l: Loop, people: ReadonlySet<string>): boolean {
  const [to] = ONE_LINK.test(l.text) ? extractLinks(l.path, l.text) : [];
  return to !== undefined && people.has(to);
}

export function stepSources(notes: Note[]): StepSources {
  const people = new Set(notes.filter((n) => typeOf(n) === "Person").map((n) => n.path));
  return { links: projectLinks(notes), loops: allLoops(notes).filter((l) => !namesOnlyPerson(l, people)) };
}

function stepOf(l: Loop, goal: string): GoalStep {
  return { text: l.text, done: l.done, ...(l.doneAt && { doneAt: l.doneAt }), ...(l.due && { due: l.due }), ...(l.every && { every: l.every }), ...(l.priority && { priority: l.priority }), path: l.path, goal, ref: ref(l.path, l.text) };
}

function towardOf(s: StepSources, goal: string): GoalStep[] {
  const projects = s.links.get(goal);
  const out: GoalStep[] = [];
  for (const l of s.loops) {
    const mine = l.path === goal || projects?.has(l.path) || l.toward?.some((v) => extractLinks(l.path, v).includes(goal));
    if (l.dropped || !mine) continue;
    out.push(stepOf(l, goal));
  }
  return out;
}

export const ownSteps = (s: StepSources, n: Note): OwnSteps => ({ note: n, targets: targetsOf(n), toward: towardOf(s, n.path) });

export function latestTick({ targets, toward }: OwnSteps): string | undefined {
  const ticked = [...targets, ...targets.flatMap((target) => target.rows), ...toward].filter((step) => step.done);
  return ticked
    .map((step) => step.doneAt)
    .filter(isDay)
    .sort()
    .at(-1);
}
