import { isGoal, isGoalOrArchived } from "../../src/core/goal-note.ts";
import { slugOf, str, titleOf, today, type Note } from "../../src/core/notes.ts";
import { relationsIn } from "../../src/core/relations.ts";
import { parentSlug } from "../../src/core/schema-kinds.ts";
import { latestTick, ownSteps, type StepSources } from "../../src/todos/goal-steps.ts";
import { OLD_GOAL_STATE } from "../../shared/todos/index.ts";
import type { Fields } from "./front-matter.ts";
import { oneDayIn } from "./one-day.ts";

export interface Step {
  what: string;
  fields: Fields;
  linkTo?: Note;
}

const NO_PARENT: Fields = { parent: undefined };

export function parentOf(notes: Note[], goal: Note): Note | undefined {
  const slug = parentSlug(goal);
  const named = notes.filter((n) => isGoalOrArchived(n) && slugOf(n) === slug);
  return named.find(isGoal) ?? named[0];
}

const says = (from: Note, to: Note) => relationsIn(from).some((r) => r.to === to.path);

function hasTie(notes: Note[], goal: Note, parent: Note): boolean {
  const parentLinksFirst = parentOf(notes, parent) === goal && parent.path < goal.path;
  return says(goal, parent) || says(parent, goal) || parentLinksFirst;
}

function parentStep(notes: Note[], goal: Note): Step | undefined {
  if (!("parent" in goal.meta)) return undefined;
  const named = str(goal.meta.parent);
  if (!named) return { what: "the empty `parent` goes", fields: NO_PARENT };
  const parent = parentOf(notes, goal);
  if (!parent) return { what: `\`parent: ${named}\` goes with no link, because there is no such goal`, fields: NO_PARENT };
  if (parent === goal) return { what: "`parent` goes with no link, because it names the goal itself", fields: NO_PARENT };
  if (hasTie(notes, goal, parent)) return { what: `\`parent\` goes, because the goal has a link with ${titleOf(parent)}`, fields: NO_PARENT };
  return { what: `\`parent\` becomes Related to ${titleOf(parent)}`, fields: NO_PARENT, linkTo: parent };
}

function stopStep(sources: StepSources, goal: Note): Step | undefined {
  const { status } = goal.meta;
  const hasStop = str(goal.meta.stopped) !== undefined;
  if (status === OLD_GOAL_STATE) {
    const stop = hasStop ? {} : { stopped: today() };
    return { what: `\`status: ${OLD_GOAL_STATE}\` becomes \`archived\`${hasStop ? "" : `, stopped on ${today()}`}`, fields: { status: "archived", ...stop } };
  }
  if (status !== "done" || hasStop) return undefined;
  const tick = latestTick(ownSteps(sources, goal));
  return { what: tick ? `stopped on ${tick}, the date of its latest tick` : `stopped on ${today()}, because it has no tick`, fields: { stopped: tick ?? today() } };
}

function whenStep(goal: Note): Step | undefined {
  const { when } = goal.meta;
  const day = typeof when === "string" ? oneDayIn(when) : undefined;
  return day ? { what: `\`when: ${when}\` becomes ${day}`, fields: { when: day } } : undefined;
}

export function stepsFor(notes: Note[], sources: StepSources, goal: Note, keepsParent: boolean): Step[] {
  return [keepsParent ? undefined : parentStep(notes, goal), stopStep(sources, goal), whenStep(goal)].filter((step) => step !== undefined);
}
