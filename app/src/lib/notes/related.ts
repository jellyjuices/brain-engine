import { appendToSection } from "@shared/line/index.ts";
import { relationLinesIn } from "@shared/relations/index.ts";
import { referenceText } from "./insert.ts";
import type { StoredNote } from "./model.ts";
import type { LinkedNote } from "./properties.ts";

type Body = Pick<StoredNote, "path" | "body">;

const RELATED = "Related";

function firstRelated(note: Body) {
  return relationLinesIn(note).find(({ relation }) => relation.heading === RELATED);
}

export function relatedOf(note: Body, notes: StoredNote[]): LinkedNote | undefined {
  const path = firstRelated(note)?.relation.to;
  const linked = notes.find((one) => one.path === path);
  return linked && { path, title: linked.title, type: linked.type };
}

function withoutEmptyRelated(lines: string[]): string {
  const at = lines.findIndex((line) => line.trim() === `# ${RELATED}`);
  const isEmpty = at >= 0 && lines.slice(at + 1).every((line) => !line.trim());
  return isEmpty ? `${lines.slice(0, at).join("\n").trimEnd()}\n` : lines.join("\n");
}

export function withRelatedOf(note: Body, before: Body): string {
  const lines = note.body.split("\n");
  const first = firstRelated(note);
  const old = firstRelated(before);
  if (!first) return note.body;
  if (!old) return withoutEmptyRelated(lines.filter((_, at) => at !== first.at));
  lines[first.at] = before.body.split("\n")[old.at] ?? "";
  return lines.join("\n");
}

export function withRelated(note: Body, target: StoredNote): string {
  const title = target.title.replace(/[[\]]/g, "");
  const line = `- ${referenceText(note.path, { ...target, title }).text}`;
  const first = firstRelated(note);
  if (!first) return appendToSection(note.body, `# ${RELATED}`, line);
  if (first.relation.to === target.path) return note.body;
  const lines = note.body.split("\n");
  lines[first.at] = line;
  return lines.join("\n");
}
