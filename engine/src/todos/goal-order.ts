import { loadAll, writeNote } from "../core/files.ts";
import { goalAt, isGoal } from "../core/goal-note.ts";
import { changeFiles } from "../core/log.ts";
import { str, titleOf, type Note } from "../core/notes.ts";
import { byGoalOrder, type GoalPlace } from "../../shared/todos/index.ts";
import { latestTick, ownSteps, stepSources, type OwnSteps } from "./goal-steps.ts";

function orderOf(n: Note): number | undefined {
  const raw = n.meta.order;
  return typeof raw === "number" && Number.isFinite(raw) ? raw : undefined;
}

export function goalPlace(own: OwnSteps): GoalPlace {
  const [order, when, lastTick] = [orderOf(own.note), str(own.note.meta.when), latestTick(own)];
  return { title: titleOf(own.note), ...(order !== undefined && { order }), ...(when && { when }), ...(lastTick && { lastTick }) };
}

function otherPlacedGoals(notes: Note[], paths: string[]): Note[] {
  const sources = stepSources(notes);
  return notes
    .filter((n) => isGoal(n) && orderOf(n) !== undefined && !paths.includes(n.path))
    .map((note) => ({ note, place: goalPlace(ownSteps(sources, note)) }))
    .sort((a, b) => byGoalOrder(a.place, b.place))
    .map(({ note }) => note);
}

export function orderGoals(root: string, paths: string[]): { paths: string[]; line: string } {
  if (new Set(paths).size !== paths.length) throw new Error("A goal is listed twice.");
  const named = paths.map((p) => goalAt(root, p));
  const moved = [...named, ...otherPlacedGoals(loadAll(root), paths)]
    .map((note, i) => ({ note, order: i + 1 }))
    .filter(({ note, order }) => orderOf(note) !== order);
  if (!moved.length) return { paths, line: "No change to the goal order" };
  changeFiles(root, moved.map(({ note }) => note.path), `goal order (${paths.length} goals)`, () => {
    for (const { note, order } of moved) writeNote(root, note.path, { ...note.meta, order }, note.body);
  });
  return { paths, line: "Changed the goal order · undo" };
}
