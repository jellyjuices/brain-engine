import { existsSync } from "node:fs";
import { join } from "node:path";
import { writeNote } from "../core/files.ts";
import { goalAt } from "../core/goal-note.ts";
import { withGoalStatus } from "../core/goal-state.ts";
import { changeFiles } from "../core/log.ts";
import { dump, type Meta, SLUG, str, titleOf, type Note } from "../core/notes.ts";
import { NOTES_HEADING, sectionRange, tidyText } from "../../shared/line/index.ts";

export interface GoalFields {
  title?: string;
  description?: string;
  why?: string;
  when?: string;
  status?: string;
  back?: string;
  areas?: string[];
  notes?: string;
}

const KEYS = ["title", "description", "why", "when", "status", "back", "areas", "notes"] as const;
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

function checkAreas(root: string, areas: string[] = []): void {
  for (const a of areas) if (!SLUG.test(a) || !existsSync(join(root, "areas", `${a}.md`))) throw new Error(`No life area "${a}".`);
}

function checked(root: string, fields: GoalFields): void {
  if (fields.title !== undefined && !tidyText(fields.title)) throw new Error("A goal needs a name.");
  for (const key of ["why", "notes"] as const) {
    if (fields[key] !== undefined && HEADING_LINE.test(fields[key])) throw new Error(`The ${key} cannot have a line that starts with "# ". Use "## " instead.`);
  }
  checkAreas(root, fields.areas);
}

function put(meta: Meta, key: string, value: string | string[]): void {
  const empty = Array.isArray(value) ? !value.length : !value.trim();
  if (empty) delete meta[key];
  else meta[key] = Array.isArray(value) ? value : value.trim();
}

function statusMeta(note: Note, fields: GoalFields): Meta {
  if (fields.status === undefined && fields.back === undefined) return { ...note.meta };
  return withGoalStatus(note.meta, fields.status ?? str(note.meta.status) ?? "active", fields.back);
}

function putWhy(meta: Meta, body: string, why: string | undefined): string {
  if (why === undefined) return body;
  if (str(meta.why) === undefined && sectionRange(body.split("\n"), WHY_HEADING)) return setSection(body, WHY_HEADING, why);
  put(meta, "why", why);
  return body;
}

function withFields(note: Note, fields: GoalFields): { meta: Meta; body: string } {
  const meta = statusMeta(note, fields);
  const plain = { ...fields, title: fields.title && tidyText(fields.title) };
  for (const key of ["title", "description", "when", "areas"] as const) if (plain[key] !== undefined) put(meta, key, plain[key]);
  if (fields.areas?.length === 0) delete meta.area;
  const body = putWhy(meta, note.body, fields.why);
  return { meta, body: fields.notes === undefined ? body : setSection(body, NOTES_HEADING, fields.notes) };
}

export function editGoal(root: string, path: string, fields: GoalFields): { path: string; changed: string[]; line: string } {
  const note = goalAt(root, path);
  const given = KEYS.filter((k) => fields[k] !== undefined);
  if (!given.length) throw new Error("Say which field to change.");
  checked(root, fields);
  const { meta, body } = withFields(note, fields);
  if (dump(meta, body) === dump(note.meta, note.body)) return { path, changed: [], line: `No change to ${titleOf(note)}` };
  changeFiles(root, [path], `goal: ${given.join(", ")} (${path})`, () => writeNote(root, path, meta, body));
  return { path, changed: [...given], line: `Changed ${titleOf({ ...note, meta })} · undo` };
}
