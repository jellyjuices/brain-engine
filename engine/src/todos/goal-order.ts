import { readNote, writeNote } from "../core/files.ts";
import { changeFiles } from "../core/log.ts";
import { titleOf, typeOf, type Note } from "../core/notes.ts";
import { parentSlug } from "../core/schema-kinds.ts";

export function orderOf(n: Note): number | undefined {
  const raw = n.meta.order;
  return typeof raw === "number" && Number.isFinite(raw) ? raw : undefined;
}

export function byGoalOrder(a: Note, b: Note): number {
  const oa = orderOf(a) ?? Number.POSITIVE_INFINITY;
  const ob = orderOf(b) ?? Number.POSITIVE_INFINITY;
  return oa === ob ? titleOf(a).localeCompare(titleOf(b)) : oa - ob;
}

export function orderGoals(root: string, paths: string[]): { paths: string[]; line: string } {
  if (new Set(paths).size !== paths.length) throw new Error("A goal is listed twice.");
  const notes = paths.map((p) => readNote(root, p));
  const notGoal = notes.find((n) => typeOf(n) !== "Goal");
  if (notGoal) throw new Error(`${notGoal.path} is not a goal.`);
  if (new Set(notes.map((n) => parentSlug(n) ?? "")).size > 1) throw new Error("Order goals that share one parent.");
  const moved = notes.filter((n, i) => orderOf(n) !== i + 1);
  if (!moved.length) return { paths, line: "No change to the goal order" };
  changeFiles(root, moved.map((n) => n.path), `goal order (${paths.length} goals)`, () => {
    for (const n of moved) writeNote(root, n.path, { ...n.meta, order: notes.indexOf(n) + 1 }, n.body);
  });
  return { paths, line: "Changed the goal order · undo" };
}
