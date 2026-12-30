import { closeQuestion, deleteLine, moveLine, sortedLines } from "../../capture/sorted.ts";
import type { DeleteLineResponse, MoveLineResponse, SortedResponse } from "../api-types.ts";
import { afterWrite, asUserError, type Ctx, existingNote, safeNotePath, text } from "../server-context.ts";
import { HttpError } from "../server-auth.ts";
import { type NewSubject, subjectFor } from "./sort-new.ts";

export function sortedRoute(c: Ctx): SortedResponse {
  const subjects = sortedLines(c.root);
  return { count: subjects.reduce((n, s) => n + s.lines.length, 0), subjects };
}

function freshSubject(c: Ctx): NewSubject | undefined {
  if (c.body.new === undefined || c.body.new === null) return undefined;
  if (c.caller === "agent") throw new HttpError(400, `A helper cannot use "new". Make the note first, then move into it.`);
  if (c.body.into !== undefined) throw new HttpError(400, `Pass "new" or "into", not both.`);
  return subjectFor(c.root, c.body.new, "new");
}

export function moveLineRoute(c: Ctx): MoveLineResponse {
  const from = safeNotePath(text(c.body.path, "path")!, true);
  existingNote(c.root, from);
  const line = text(c.body.line, "line")!;
  const fresh = freshSubject(c);
  const into = fresh?.into ?? safeNotePath(text(c.body.into, "into")!, true);
  if (!fresh?.draft) existingNote(c.root, into);
  return afterWrite(c.root, () => asUserError(() => moveLine(c.root, from, line, into, { made: fresh?.draft })));
}

export function deleteLineRoute(c: Ctx): DeleteLineResponse {
  const path = safeNotePath(text(c.body.path, "path")!, true);
  existingNote(c.root, path);
  const line = text(c.body.line, "line")!;
  return afterWrite(c.root, () => asUserError(() => deleteLine(c.root, path, line)));
}

function noteLine(c: Ctx): { path: string; line: string } {
  const path = safeNotePath(text(c.body.path, "path")!, true);
  existingNote(c.root, path);
  const line = text(c.body.line, "line")!;
  return { path, line };
}

export function closeQuestionRoute(c: Ctx): DeleteLineResponse {
  const { path, line } = noteLine(c);
  return afterWrite(c.root, () => asUserError(() => closeQuestion(c.root, path, line)));
}
