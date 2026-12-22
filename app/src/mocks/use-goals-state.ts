import { useState } from "react";
import { FULL_GOAL, NEW_GOAL, scenarioData } from "./goals-data.ts";
import { newId, TODAY } from "./goals-dates.ts";
import { inOrder, makeTie } from "./goals-links.ts";
import type {
  Approach,
  Goal,
  GoalPageView,
  GoalStop,
  HistoryEntry,
  Line,
  Place,
  Scenario,
  SheetAsk,
  Start,
  Tie,
  TieWord,
} from "./goals-types.ts";

const HOME: Place = { name: "goals" };

function goalPlace(id: string, view: GoalPageView = "now"): Place {
  return { name: "goal", id, view };
}

const STARTS: Record<Start, Place[]> = {
  goals: [HOME],
  goal: [HOME, goalPlace(FULL_GOAL)],
  history: [HOME, goalPlace(FULL_GOAL), goalPlace(FULL_GOAL, "history")],
  new: [HOME, goalPlace(NEW_GOAL)],
};

function putLine(lines: Line[], id: string, line: Line | undefined) {
  if (!line) return lines.filter((old) => old.id !== id);
  return lines.some((old) => old.id === id)
    ? lines.map((old) => (old.id === id ? line : old))
    : [...lines, line];
}

function startTrail(approach: Approach, start: Start) {
  const trail = STARTS[start];
  return approach === "G2" ? [...new Set([HOME, ...trail.slice(-1)])] : trail;
}

export function useGoalsState(approach: Approach, scenario: Scenario, start: Start) {
  const [data] = useState(() => scenarioData(scenario));
  const [goals, setGoals] = useState<Goal[]>(data.goals);
  const [ties, setTies] = useState<Tie[]>(data.ties);
  const [order, setOrder] = useState<string[] | null>(null);
  const [trail, setTrail] = useState<Place[]>(() => startTrail(approach, start));
  const [sheet, setSheet] = useState<SheetAsk | null>(null);

  function change(id: string, next: (goal: Goal) => Goal) {
    setGoals((all) => all.map((goal) => (goal.id === id ? next(goal) : goal)));
  }

  function show(next: Place[]) {
    setTrail(next);
    window.scrollTo(0, 0);
  }

  return {
    goals,
    ties,
    sheet,
    active: inOrder(goals, order),
    place: trail.at(-1) ?? HOME,
    order: setOrder,
    ask: setSheet,
    closeSheet: () => setSheet(null),
    change,
    open: (id: string, view?: GoalPageView) => show([...trail, goalPlace(id, view)]),
    openStopped: () => show([...trail, { name: "stopped" }]),
    swap: (id: string, view: GoalPageView) =>
      setTrail([...trail.slice(0, -1), goalPlace(id, view)]),
    back: () => show(trail.length > 1 ? trail.slice(0, -1) : [HOME]),
    saveLine: (goalId: string, lineId: string, line?: Line, entry?: HistoryEntry) =>
      change(goalId, (goal) => ({
        ...goal,
        moved: entry ? TODAY : goal.moved,
        lines: putLine(goal.lines, lineId, line),
        history: entry ? [entry, ...goal.history] : goal.history,
      })),
    addGoal: (title: string) => {
      const id = newId();
      setGoals((all) => [
        ...all,
        { id, title, areas: [], moved: TODAY, lines: [], todos: [], history: [] },
      ]);
      setOrder((kept) => kept && [id, ...kept]);
      show([HOME, goalPlace(id)]);
    },
    link: (id: string, other: string, word: TieWord) =>
      setTies((all) => [...all, makeTie(id, other, word)]),
    stop: (id: string, stop: GoalStop | undefined, entry?: HistoryEntry) =>
      change(id, (goal) => ({
        ...goal,
        stop,
        moved: TODAY,
        history: entry ? [entry, ...goal.history] : goal.history,
      })),
    remove: (id: string) => {
      setGoals((all) => all.filter((goal) => goal.id !== id));
      show([HOME]);
    },
  };
}

export type GoalsState = ReturnType<typeof useGoalsState>;
