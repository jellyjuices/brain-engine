import { areasOf, descOf, str, today, type Note } from "../core/notes.ts";
import { decisionsUnder } from "./decisions.ts";
import { goalLinks, sectionText } from "./goal-links.ts";
import { NOTES_HEADING } from "../../shared/line/index.ts";
import { goalListsOf, historyIn, todoOrder, type GoalLists, type GoalStep, type GoalSummary, type GoalView } from "../../shared/todos/index.ts";
import { goalPlace } from "../todos/goal-order.ts";
import { ownSteps, stepSources, type OwnSteps } from "../todos/goal-steps.ts";
import { goalTies } from "../todos/goal-ties.ts";
import { isGoal } from "../core/goal-note.ts";
import { goalStops } from "../core/goal-state.ts";

const uniq = (steps: GoalStep[]) => [...new Map(steps.map((s) => [`${s.path}\n${s.text}`, s])).values()];

function nextOf(toward: GoalStep[]): GoalStep | undefined {
  return toward.filter((s) => !s.done).sort(todoOrder("all", today()))[0];
}

function summaryOf(notes: Note[], own: OwnSteps): GoalSummary {
  const { note } = own;
  const next = nextOf(own.toward);
  const description = descOf(note);
  return {
    path: note.path,
    status: str(note.meta.status) ?? "active",
    areas: areasOf(note),
    ...goalPlace(own),
    ...goalStops(note),
    ...(next && { next }),
    ...(description && { description }),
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

export function goalLists(notes: Note[]): GoalLists {
  const sources = stepSources(notes);
  return goalListsOf(notes.filter(isGoal).map((n) => summaryOf(notes, ownSteps(sources, n))));
}
