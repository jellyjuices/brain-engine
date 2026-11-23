import { loadAll } from "../../core/files.ts";
import { decisionView } from "../../reports/decisions.ts";
import { goalList, goalView } from "../../reports/goals.ts";
import { addTargets, crossOff } from "../../todos/goal-targets.ts";
import type { DecisionResponse, GoalResponse, GoalsResponse } from "../api-types.ts";
import { HttpError } from "../server-auth.ts";
import { afterWrite, asUserError, existingNote, safeNotePath, text, textList, type Ctx } from "../server-context.ts";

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
  return view;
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
