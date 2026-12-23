import { readFileSync } from "node:fs";
import { join } from "node:path";
import { loadAll, writeAtomic } from "../src/core/files.ts";
import { isGoalOrArchived } from "../src/core/goal-note.ts";
import { changeFiles } from "../src/core/log.ts";
import { DIRS, folderOf, slugOf, type Note } from "../src/core/notes.ts";
import { parentSlug } from "../src/core/schema-kinds.ts";
import { stepSources } from "../src/todos/goal-steps.ts";
import { withTie } from "../src/todos/goal-ties.ts";
import { editedText } from "./goals/front-matter.ts";
import { settingEdits, type Edit } from "./goals/settings.ts";
import { parentOf, stepsFor, type Step } from "./goals/steps.ts";

export interface GoalChange {
  path: string;
  what: string;
}

export interface GoalsResult {
  changes: GoalChange[];
  kept: GoalChange[];
  wrote: boolean;
}

const GOAL_TYPE = /^type:\s*["']?Goal\b/m;

const textOf = (root: string, path: string) => readFileSync(join(root, path), "utf8");

function isBrokenGoal(root: string, n: Note): boolean {
  if (!n.error) return false;
  return folderOf(n) === "goals" || (folderOf(n) === DIRS.archive && GOAL_TYPE.test(textOf(root, n.path)));
}

function goalEdit(root: string, goal: Note, steps: Step[]): Edit {
  const { path } = goal;
  const fields = Object.assign({}, ...steps.map((step) => step.fields));
  const parent = steps.find((step) => step.linkTo)?.linkTo;
  const body = parent ? withTie(goal.body, path, parent) : goal.body;
  const text = editedText(textOf(root, path), goal, fields, body);
  if (text === undefined) return { path, what: ["stays, because this command cannot change the form of its front matter. Change it by hand"] };
  return { path, what: steps.map((step) => step.what), text };
}

function brokenEdit(n: Note): Edit {
  return { path: n.path, what: [`skipped, because its front matter is not valid YAML. Fix it, then run this again (${n.error})`] };
}

function plan(root: string): Edit[] {
  const notes = loadAll(root);
  const sources = stepSources(notes);
  const broken = notes.filter((n) => isBrokenGoal(root, n));
  const brokenSlugs = new Set<string | undefined>(broken.map(slugOf));
  const goals = notes.filter(isGoalOrArchived).flatMap((goal) => {
    const keepsParent = !parentOf(notes, goal) && brokenSlugs.has(parentSlug(goal));
    const steps = stepsFor(notes, sources, goal, keepsParent);
    const waits = { path: goal.path, what: ["`parent` stays, because the note of that goal is skipped"] };
    return [...(steps.length ? [goalEdit(root, goal, steps)] : []), ...(keepsParent ? [waits] : [])];
  });
  return [...goals, ...broken.map(brokenEdit), ...settingEdits(root)];
}

const linesOf = (edits: Edit[]): GoalChange[] => edits.flatMap(({ path, what }) => what.map((words) => ({ path, what: words })));

export function migrateGoals(root: string, opts: { write?: boolean } = {}): GoalsResult {
  const edits = plan(root);
  const ready = edits.flatMap(({ path, what, text }) => (text === undefined ? [] : [{ path, what, text }]));
  const result = { changes: linesOf(ready), kept: linesOf(edits.filter((edit) => edit.text === undefined)) };
  if (!opts.write || !ready.length) return { ...result, wrote: false };
  changeFiles(root, ready.map((edit) => edit.path), `migrate goals (${ready.length} files)`, () => {
    for (const { path, text } of ready) writeAtomic(join(root, path), text);
  });
  return { ...result, wrote: true };
}

export function runGoals(root: string, write: boolean, say: (s: string) => void): number {
  const { changes, kept, wrote } = migrateGoals(root, { write });
  if (!changes.length) say("Nothing is left to change.");
  for (const { path, what } of [...changes, ...kept]) say(`${path}: ${what}`);
  if (changes.length && !write) say("Dry run. Add --write to apply.");
  if (wrote) say("Done. One undo takes all of it back.");
  return 0;
}
