import { closeQuestion, deleteLine, moveLine, sortedLines } from "../../capture/sorted.ts";
import type { DeleteLineResponse, MoveLineResponse, SortedResponse } from "../api-types.ts";
import { afterWrite, asUserError, type Ctx, existingNote, safeNotePath, text } from "../server-context.ts";

export function sortedRoute(c: Ctx): SortedResponse {
  const subjects = sortedLines(c.root);
  return { count: subjects.reduce((n, s) => n + s.lines.length, 0), subjects };
}

function moveTo(c: Ctx, into: string): MoveLineResponse {
  const from = safeNotePath(text(c.body.path, "path")!, true);
  existingNote(c.root, from);
  existingNote(c.root, into);
  const line = text(c.body.line, "line")!;
  return afterWrite(c.root, () => asUserError(() => moveLine(c.root, from, line, into)));
}

export function moveLineRoute(c: Ctx): MoveLineResponse {
  return moveTo(c, safeNotePath(text(c.body.into, "into")!, true));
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
