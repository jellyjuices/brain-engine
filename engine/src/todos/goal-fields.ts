import { existsSync } from "node:fs";
import { join } from "node:path";
import { readNote, writeNote } from "../core/files.ts";
import { changeFiles } from "../core/log.ts";
import { dump, SLUG, str, titleOf, typeOf, type Note } from "../core/notes.ts";
import { loadSchema } from "../core/schema.ts";
import { NOTES_HEADING, sectionRange, tidyText } from "../../shared/line/index.ts";

export interface GoalFields {
  title?: string;
  description?: string;
  why?: string;
  when?: string;
  status?: string;
  areas?: string[];
  notes?: string;
}

const KEYS = ["title", "description", "why", "when", "status", "areas", "notes"] as const;
const WHY_HEADING = "# Why";
const HEADING_LINE = /^# /m;

function setSection(body: string, heading: string, content: string): string {
  const lines = body.replace(/\s+$/, "").split("\n");
  const range = sectionRange(lines, heading);
  const block = content.trim() ? ["", ...content.trim().split("\n"), ""] : [""];
  if (!range) return content.trim() ? `${lines.join("\n")}\n\n${heading}\n${block.join("\n")}` : body;
  lines.splice(range[0], range[1] - range[0], ...block);
  return lines.join("\n").replace(/\n+$/, "") + "\n";
}

function checked(root: string, fields: GoalFields): void {
  if (fields.title !== undefined && !tidyText(fields.title)) throw new Error("A goal needs a name.");
  for (const key of ["why", "notes"] as const) {
    if (fields[key] !== undefined && HEADING_LINE.test(fields[key])) throw new Error(`The ${key} cannot have a line that starts with "# ". Use "## " instead.`);
  }
  if (fields.status !== undefined && !loadSchema(root).goalStatus.includes(fields.status)) throw new Error(`"${fields.status}" is not a goal status.`);
  if (fields.areas === undefined) return;
  if (!fields.areas.length) throw new Error("A goal needs at least one life area.");
  for (const a of fields.areas) if (!SLUG.test(a) || !existsSync(join(root, "areas", `${a}.md`))) throw new Error(`No life area "${a}".`);
}

function put(meta: Record<string, unknown>, key: string, value: string | string[]): void {
  const empty = Array.isArray(value) ? !value.length : !value.trim();
  if (empty) delete meta[key];
  else meta[key] = Array.isArray(value) ? value : value.trim();
}

export function editGoal(root: string, path: string, fields: GoalFields): { path: string; changed: string[]; line: string } {
  const note: Note = readNote(root, path);
  if (typeOf(note) !== "Goal") throw new Error(`${path} is not a goal.`);
  const given = KEYS.filter((k) => fields[k] !== undefined);
  if (!given.length) throw new Error("Say which field to change.");
  checked(root, fields);
  const meta = { ...note.meta };
  let body = note.body;
  for (const key of given) {
    const value = fields[key]!;
    if (key === "notes") body = setSection(body, NOTES_HEADING, value as string);
    else if (key === "why" && str(meta.why) === undefined && sectionRange(body.split("\n"), WHY_HEADING)) body = setSection(body, WHY_HEADING, value as string);
    else put(meta, key, key === "title" ? tidyText(value as string) : value);
  }
  if (dump(meta, body) === dump(note.meta, note.body)) return { path, changed: [], line: `No change to ${titleOf(note)}` };
  changeFiles(root, [path], `goal: ${given.join(", ")} (${path})`, () => writeNote(root, path, meta, body));
  return { path, changed: [...given], line: `Changed ${titleOf({ ...note, meta })} · undo` };
}
