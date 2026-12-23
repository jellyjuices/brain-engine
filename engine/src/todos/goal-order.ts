import { loadAll, writeNote } from "../core/files.ts";
import { goalAt, isGoal } from "../core/goal-note.ts";
import { changeFiles } from "../core/log.ts";
import { titleOf, type Note } from "../core/notes.ts";
import { isDay } from "../../shared/todos/index.ts";
import { latestTick, ownSteps, stepSources, type OwnSteps } from "./goal-steps.ts";

const LAST_PLACE = Number.MAX_SAFE_INTEGER;
const NO_DATE = "9999";

function orderOf(n: Note): number | undefined {
  const raw = n.meta.order;
  return typeof raw === "number" && Number.isFinite(raw) ? raw : undefined;
}

const placeOf = ({ note }: OwnSteps) => orderOf(note) ?? LAST_PLACE;
const dateOf = ({ note }: OwnSteps) => (isDay(note.meta.when) ? note.meta.when : NO_DATE);
const byTick = (a: OwnSteps, b: OwnSteps) => (latestTick(b) ?? "").localeCompare(latestTick(a) ?? "");

export function byGoalOrder(a: OwnSteps, b: OwnSteps): number {
  return placeOf(a) - placeOf(b) || dateOf(a).localeCompare(dateOf(b)) || byTick(a, b) || titleOf(a.note).localeCompare(titleOf(b.note));
}

function otherPlacedGoals(notes: Note[], paths: string[]): Note[] {
  const sources = stepSources(notes);
  return notes
    .filter((n) => isGoal(n) && orderOf(n) !== undefined && !paths.includes(n.path))
    .map((n) => ownSteps(sources, n))
    .sort(byGoalOrder)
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
