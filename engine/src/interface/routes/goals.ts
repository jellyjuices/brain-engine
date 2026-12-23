import { loadAll } from "../../core/files.ts";
import { GOAL_STATES } from "../../../shared/todos/index.ts";
import { decisionView } from "../../reports/decisions.ts";
import { goalList, goalView } from "../../reports/goals.ts";
import { editGoal, type GoalFields } from "../../todos/goal-fields.ts";
import { addTargets, crossOff } from "../../todos/goal-targets.ts";
import { orderGoals } from "../../todos/goal-order.ts";
import { setGoalTie, TIE_KINDS } from "../../todos/goal-ties.ts";
import { goalsOfNote } from "../../reports/note-goals.ts";
import type { DecisionResponse, GoalResponse, GoalsResponse, NoteGoalsResponse } from "../api-types.ts";
import { HttpError } from "../server-auth.ts";
import { afterWrite, asUserError, existingNote, fileText, hash, safeNotePath, text, textList, type Ctx } from "../server-context.ts";

function pathOf(rest: string, dir: string): string {
  let raw: string;
  try {
    raw = decodeURIComponent(rest);
  } catch {
    throw new HttpError(400, "That path is not valid.");
  }
  if (!raw || raw.includes("..")) throw new HttpError(400, "Say which note: a slug or a path.");
  return raw.endsWith(".md") ? raw : `${dir}/${raw}.md`;
}

export function goalsRoute(c: Ctx): GoalsResponse {
  return { goals: goalList(loadAll(c.root)) };
}

export function goalRoute(c: Ctx, rest: string): GoalResponse {
  const view = goalView(loadAll(c.root), pathOf(rest, "goals"));
  if (!view) throw new HttpError(404, `No goal at ${rest}.`);
  return { ...view, hash: hash(fileText(c.root, view.path)), statuses: [...GOAL_STATES] };
}

export function noteGoalsRoute(c: Ctx): NoteGoalsResponse {
  const path = safeNotePath(text(c.url.searchParams.get("path"), "path")!, false);
  existingNote(c.root, path);
  return { path, goals: goalsOfNote(loadAll(c.root), path) };
}

export function goalPath(root: string, raw: unknown, name: string): string {
  const path = safeNotePath(text(raw, name)!, true);
  existingNote(root, path);
  return path;
}

export function crossOffRoute(c: Ctx) {
  const path = goalPath(c.root, c.body.path, "path");
  const target = text(c.body.text, "text")!;
  return afterWrite(c.root, () => asUserError(() => crossOff(c.root, path, target)));
}

export function editGoalRoute(c: Ctx) {
  const path = goalPath(c.root, c.body.path, "path");
  const base = text(c.body.base, "base")!;
  const fields: GoalFields = {};
  for (const key of ["title", "description", "why", "when", "status", "back", "notes"] as const) {
    const v = c.body[key];
    if (v === undefined) continue;
    if (typeof v !== "string") throw new HttpError(400, `"${key}" must be text.`);
    fields[key] = v;
  }
  const areas = textList(c.body.areas, "areas");
  if (areas) fields.areas = areas;
  if (hash(fileText(c.root, path)) !== base) throw new HttpError(409, "This goal changed since you read it.");
  return afterWrite(c.root, () => asUserError(() => editGoal(c.root, path, fields)));
}

export function goalTiesRoute(c: Ctx) {
  const path = goalPath(c.root, c.body.path, "path");
  const to = goalPath(c.root, c.body.to, "to");
  const kind = TIE_KINDS.find((k) => k === c.body.kind);
  if (!kind) throw new HttpError(400, `"kind" must be one of: ${TIE_KINDS.join(", ")}.`);
  return afterWrite(c.root, () => asUserError(() => setGoalTie(c.root, path, to, kind)));
}

export function goalOrderRoute(c: Ctx) {
  const raw = textList(c.body.paths, "paths");
  if (!raw?.length) throw new HttpError(400, `Missing "paths".`);
  const paths = raw.map((p) => goalPath(c.root, p, "paths"));
  return afterWrite(c.root, () => asUserError(() => orderGoals(c.root, paths)));
}

export function addTargetsRoute(c: Ctx) {
  const path = goalPath(c.root, c.body.path, "path");
  const texts = textList(c.body.texts, "texts");
  if (!texts?.length) throw new HttpError(400, `Missing "texts".`);
  return afterWrite(c.root, () => asUserError(() => addTargets(c.root, path, texts)));
}

export function decisionRoute(c: Ctx, rest: string): DecisionResponse {
  const view = decisionView(loadAll(c.root), pathOf(rest, "decisions"));
  if (!view) throw new HttpError(404, `No decision at ${rest}.`);
  return view;
}
