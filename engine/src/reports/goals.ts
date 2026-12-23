import { addDays, areasOf, descOf, slugOf, str, titleOf, today, type Note } from "../core/notes.ts";
import { parentSlug } from "../core/schema-kinds.ts";
import { decisionsUnder } from "./decisions.ts";
import { goalLinks, sectionText } from "./goal-links.ts";
import { NOTES_HEADING } from "../../shared/line/index.ts";
import { historyIn, leadOf, todoOrder, type GoalRef, type GoalStep, type GoalSummary, type GoalTarget, type GoalView, type GoalWin } from "../../shared/todos/index.ts";
import { byGoalOrder } from "../todos/goal-order.ts";
import { ownSteps, stepSources, type OwnSteps, type StepSources } from "../todos/goal-steps.ts";
import { goalTies } from "../todos/goal-ties.ts";
import { isGoal, isGoalOrArchived } from "../core/goal-note.ts";
import { goalStops } from "../core/goal-state.ts";

const RECENT_DAYS = 30;
const NO_BACK_DATE = "9998";
const AFTER_PAUSED = "9999";

const percentOf = (done: number, total: number) => (total ? Math.round((100 * done) / total) : 0);

interface Scope {
  notes: Note[];
  sources: StepSources;
  subs: Map<string, OwnSteps[]>;
}

function subgoalMap(notes: Note[], sources: StepSources): Map<string, OwnSteps[]> {
  const out = new Map<string, OwnSteps[]>();
  for (const n of notes) {
    const parent = isGoal(n) ? parentSlug(n) : undefined;
    if (parent) out.set(parent, [...(out.get(parent) ?? []), ownSteps(sources, n)]);
  }
  for (const list of out.values()) list.sort(byGoalOrder);
  return out;
}

function scopeOf(notes: Note[]): Scope {
  const sources = stepSources(notes);
  return { notes, sources, subs: subgoalMap(notes, sources) };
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

function nextOf(toward: GoalStep[]): GoalStep | undefined {
  return toward.filter((s) => !s.done).sort(todoOrder("all", today()))[0];
}

interface Progress {
  own: OwnSteps;
  parts: OwnSteps[];
  targets: GoalTarget[];
  toward: GoalStep[];
  wins: GoalWin[];
}

const tally = (parts: OwnSteps[]) => {
  const steps = [...uniq(parts.flatMap((p) => p.targets)), ...uniq(parts.flatMap((p) => p.toward))];
  const done = steps.filter((s) => s.done).length;
  return { done, total: steps.length, percent: percentOf(done, steps.length) };
};

function goalRef(n: Note, parts: OwnSteps[]): GoalRef {
  return { path: n.path, title: titleOf(n), status: str(n.meta.status) ?? "active", areas: areasOf(n), ...tally(parts) };
}

function progressOf(s: Scope, own: OwnSteps): Progress {
  const subs = isGoal(own.note) ? s.subs.get(slugOf(own.note)) : undefined;
  const parts = [own, ...(subs ?? [])];
  const targets = parts.flatMap((p) => p.targets);
  const toward = uniq(parts.flatMap((p) => p.toward));
  return { own, parts, targets, toward, wins: winsOf(targets, toward) };
}

function summaryOf(s: Scope, p: Progress): GoalSummary {
  const { note, targets, toward } = p.own;
  const since = addDays(today(), -RECENT_DAYS);
  const next = nextOf(toward);
  const lead = leadOf(targets);
  return {
    ...goalRef(note, p.parts),
    ...goalStops(note),
    recent: p.wins.filter((w) => w.date && w.date >= since).length,
    ...(next && { next }),
    ...(lead && { lead }),
    subgoals: p.parts.slice(1).map((sub) => goalRef(sub.note, [sub])),
    decisions: decisionsUnder(s.notes, note.path),
  };
}

export function goalView(notes: Note[], path: string): GoalView | undefined {
  const n = notes.find((x) => x.path === path && isGoal(x));
  if (!n) return undefined;
  const s = scopeOf(notes);
  const p = progressOf(s, ownSteps(s.sources, n));
  const summary = summaryOf(s, p);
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
    history: historyIn(n.body, p.own.targets),
    ...goalLinks(notes, n, shown),
    notes: sectionText(n, NOTES_HEADING),
  };
}

const backOf = (goal: GoalSummary) => (goal.state === "paused" ? (goal.back ?? NO_BACK_DATE) : AFTER_PAUSED);

function byStop(a: GoalSummary, b: GoalSummary): number {
  return backOf(a).localeCompare(backOf(b)) || (b.stopped ?? "").localeCompare(a.stopped ?? "") || a.title.localeCompare(b.title);
}

export interface GoalLists {
  goals: GoalSummary[];
  stopped: GoalSummary[];
}

export function goalLists(notes: Note[]): GoalLists {
  const s = scopeOf(notes);
  const all = notes
    .filter(isGoalOrArchived)
    .map((n) => ownSteps(s.sources, n))
    .sort(byGoalOrder)
    .map((own) => summaryOf(s, progressOf(s, own)));
  return {
    goals: all.filter((goal) => goal.state === "active"),
    stopped: all.filter((goal) => goal.state !== "active").sort(byStop),
  };
}
