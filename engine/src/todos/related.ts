import { goalLink } from "../core/goal-note.ts";
import type { Note } from "../core/notes.ts";
import { relationLinesIn } from "../../shared/relations/index.ts";
import { withoutLines, withTie } from "./goal-ties.ts";

export function withRelated(path: string, body: string, target: Note | null): string {
  const first = relationLinesIn({ path, body }).find(({ relation }) => relation.heading === "Related");
  if (!first) return target ? withTie(body, path, target) : body;
  if (!target) return withoutLines(body, new Set([first.at]));
  if (first.relation.to === target.path) return body;
  const lines = body.split("\n");
  lines[first.at] = `- ${goalLink(path, target)}`;
  return lines.join("\n");
}
