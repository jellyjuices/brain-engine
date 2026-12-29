import { existsSync } from "node:fs";
import { join, posix } from "node:path";
import { appendToSection, LOOPS_HEADING, newTodoLine, type TodoPatch } from "../../shared/line/index.ts";
import { type Meta, type Note, SLUG, titleOf, today, typeOf } from "../core/notes.ts";
import { nextAreaColor } from "../core/area-colors.ts";
import { hasNote, readNote } from "../core/files.ts";
import { headingForType } from "../core/relations.ts";
import { loadSchema } from "../core/schema.ts";
import { withGoalStatus } from "../core/goal-state.ts";
import { statusChoices } from "../core/schema-kinds.ts";
import { type Alongside, draftNote, writeDraft } from "./actions.ts";
import { whenFrom } from "./file.ts";

export interface RelationInput {
  to: string;
  role?: string;
  time?: string;
}

export interface TodoInput {
  text: string;
  when?: string;
  toward?: string;
}

export interface BuildSpec {
  type: string;
  title: string;
  description?: string;
  fields?: Record<string, string | string[]>;
  areas?: string[];
  sections?: Record<string, string[]>;
  relations?: RelationInput[];
  todos?: TodoInput[];
  extra?: Meta;
  alongside?: Alongside;
}

const FIELD_NAMES = ["why", "when", "date", "with", "decide_by", "subjects", "birthday", "from", "renews", "status"];
const DATE_FIELDS = ["date", "decide_by", "birthday", "renews"];
const isDay = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
const clean = (v: string | undefined) => v?.replace(/[·\n]/g, " ").trim() || undefined;

function statusMeta(meta: Meta, type: string, root: string): Meta {
  if (meta.status === undefined) return meta;
  const status = String(meta.status);
  const choices = statusChoices(type, loadSchema(root));
  if (!choices.includes(status)) throw new Error(`"status" must be one of: ${choices.join(", ")}.`);
  return type === "Goal" ? withGoalStatus(meta, status) : meta;
}

function fieldMeta(fields: BuildSpec["fields"], type: string, root: string): Meta {
  const out: Meta = {};
  for (const [key, value] of Object.entries(fields ?? {})) {
    if (!FIELD_NAMES.includes(key)) throw new Error(`"fields" cannot set ${key}. Use one of: ${FIELD_NAMES.join(", ")}.`);
    if (DATE_FIELDS.includes(key) && value !== "" && !(typeof value === "string" && isDay(value))) throw new Error(`"${key}" must look like 2026-11-20.`);
    out[key] = value;
  }
  return statusMeta(out, type, root);
}

function areaMeta(root: string, type: string, areas: string[] | undefined): Meta {
  if (!areas) return {};
  if (!areas.length && type !== "Goal") throw new Error(`"areas" needs at least one area.`);
  for (const a of areas) if (!SLUG.test(a) || !existsSync(join(root, "areas", `${a}.md`))) throw new Error(`No area "${a}". Areas are notes in areas/.`);
  return { areas: [...new Set(areas)] };
}

function target(root: string, path: string): Note {
  if (!hasNote(root, path)) throw new Error(`No note at ${path}.`);
  return readNote(root, path);
}

const linkTo = (from: string, to: Note) => `[${titleOf(to).split(",")[0]}](${posix.relative(posix.dirname(from), to.path)})`;

type When = NonNullable<ReturnType<typeof whenFrom>>;

function parsedWhen(word?: string): When | undefined {
  if (!word) return undefined;
  const when = whenFrom(word);
  if (!when) throw new Error(`"${word}" is not a day I know.`);
  return when;
}

const DATED_KINDS = new Set(["date", "today"]);
const PLAIN_KINDS = new Set(["date", "note", "today"]);

function whenPatch(when?: When): TodoPatch {
  if (!when) return {};
  if (DATED_KINDS.has(when.kind)) return { due: when.due ?? today() };
  return PLAIN_KINDS.has(when.kind) ? {} : { outcome: when.kind as TodoPatch["outcome"] };
}

function todoPatch(t: TodoInput, rel: string, root: string): TodoPatch & { text: string } {
  const toward = t.toward ? { toward: [linkTo(rel, target(root, t.toward))] } : {};
  return { text: t.text.trim(), ...whenPatch(parsedWhen(t.when)), ...toward };
}

function withSections(start: string, sections: BuildSpec["sections"]): string {
  let body = start;
  for (const [heading, lines] of Object.entries(sections ?? {}))for (const line of lines) body = appendToSection(body, heading.startsWith("#") ? heading : `# ${heading}`, line);
  return body;
}

function withRelations(root: string, rel: string, start: string, relations: BuildSpec["relations"]): string {
  let body = start;
  const seen = new Set<string>([rel]);
  for (const r of relations ?? []) {
    if (seen.has(r.to)) continue;
    seen.add(r.to);
    const note = target(root, r.to);
    const line = [`- ${linkTo(rel, note)}`, clean(r.role), clean(r.time)].filter(Boolean).join(" · ");
    body = appendToSection(body, headingForType(typeOf(note)), line);
  }
  return body;
}

const withTodos = (root: string, rel: string, start: string, todos: BuildSpec["todos"]): string =>
  (todos ?? []).reduce((body, t) => appendToSection(body, LOOPS_HEADING, newTodoLine(todoPatch(t, rel, root))), start);

export function buildNote(root: string, spec: BuildSpec): Note {
  const fields = fieldMeta(spec.fields, spec.type, root);
  const color = spec.type === "Area" ? nextAreaColor(root) : undefined;
  const extra: Meta = { ...(color && { color }), ...fields, ...areaMeta(root, spec.type, spec.areas), description: spec.description ?? "", ...spec.extra };
  const draft = draftNote(root, spec.type, spec.title, extra);
  if (spec.areas) delete draft.meta.area;
  const sectioned = withSections(draft.body, spec.sections);
  const related = withRelations(root, draft.rel, sectioned, spec.relations);
  const body = withTodos(root, draft.rel, related, spec.todos);
  return writeDraft(root, { ...draft, body }, spec.alongside);
}
