import { areasOf, descOf, str, titleOf, today, type Note } from "../core/notes.ts";
import { decisionsUnder } from "./decisions.ts";
import { goalLinks, sectionText } from "./goal-links.ts";
import { NOTES_HEADING } from "../../shared/line/index.ts";
import { historyIn, leadOf, todoOrder, type GoalLists, type GoalStep, type GoalSummary, type GoalView } from "../../shared/todos/index.ts";
import { byGoalOrder } from "../todos/goal-order.ts";
import { ownSteps, stepSources, type OwnSteps } from "../todos/goal-steps.ts";
import { goalTies } from "../todos/goal-ties.ts";
import { isGoal } from "../core/goal-note.ts";
import { goalStops } from "../core/goal-state.ts";

const NO_BACK_DATE = "9998";
const AFTER_PAUSED = "9999";

const uniq = (steps: GoalStep[]) => [...new Map(steps.map((s) => [`${s.path}\n${s.text}`, s])).values()];

function nextOf(toward: GoalStep[]): GoalStep | undefined {
  return toward.filter((s) => !s.done).sort(todoOrder("all", today()))[0];
}

function summaryOf(notes: Note[], { note, targets, toward }: OwnSteps): GoalSummary {
  const next = nextOf(toward);
  const lead = leadOf(targets);
  return {
    path: note.path,
    title: titleOf(note),
    status: str(note.meta.status) ?? "active",
    areas: areasOf(note),
    ...goalStops(note),
    ...(next && { next }),
    ...(lead && { lead }),
    decisions: decisionsUnder(notes, note.path),
  };
}

export function goalView(notes: Note[], path: string): GoalView | undefined {
  const n = notes.find((x) => x.path === path && isGoal(x));
  if (!n) return undefined;
  const own = ownSteps(stepSources(notes), n);
  const summary = summaryOf(notes, own);
  const ties = goalTies(notes, n);
  const shown = new Set([n.path, ...[...summary.decisions, ...ties].map((x) => x.path)]);
  return {
    ...summary,
    description: descOf(n),
    why: str(n.meta.why) ?? sectionText(n, "# Why"),
    ties,
    targets: own.targets,
    toward: uniq(own.toward),
    history: historyIn(n.body, own.targets),
    ...goalLinks(notes, n, shown),
    notes: sectionText(n, NOTES_HEADING),
  };
}

const backOf = (goal: GoalSummary) => (goal.state === "paused" ? (goal.back ?? NO_BACK_DATE) : AFTER_PAUSED);

function byStop(a: GoalSummary, b: GoalSummary): number {
  return backOf(a).localeCompare(backOf(b)) || (b.stopped ?? "").localeCompare(a.stopped ?? "") || a.title.localeCompare(b.title);
}

export function goalLists(notes: Note[]): GoalLists {
  const sources = stepSources(notes);
  const all = notes
    .filter(isGoal)
    .map((n) => ownSteps(sources, n))
    .sort(byGoalOrder)
    .map((own) => summaryOf(notes, own));
  return {
    goals: all.filter((goal) => goal.state === "active"),
    stopped: all.filter((goal) => goal.state !== "active").sort(byStop),
  };
}
