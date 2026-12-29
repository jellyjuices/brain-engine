import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DIRS, dump, folderOf, localStamp, type Meta, type Note, nowStamp, hasTag, parse, today, typeOf } from "../core/notes.ts";
import { loadAll, moveNote, readNote, slugify, uniquePath, writeAtomic, writeNote } from "../core/files.ts";
import { changeFiles, log } from "../core/log.ts";
import { loadSchema, type Schema } from "../core/schema.ts";
import { isOwnerWriter } from "../core/owner.ts";
import { splitPriorityToken, type Priority } from "../../shared/line/index.ts";
import { escapeRegex } from "../../shared/regex/index.ts";
import { splitPrefix } from "./file.ts";
import { withPickedTags } from "./picked.ts";
import { bodyWithTag, isSystemTag } from "../../shared/tags/index.ts";


export interface CaptureInput {
  text: string;
  tags?: string[];
  area?: string;
  clientId?: string;
  createdAt?: string;
  by?: string;
  priority?: Priority;
  from?: string;
  toward?: string;
}

const filled = (fields: Meta): Meta => Object.fromEntries(Object.entries(fields).filter(([, value]) => value));

export function capture(root: string, input: CaptureInput): Note {
  if (input.clientId) {
    const existing = loadAll(root).find((n) => n.meta.client_id === input.clientId);
    if (existing) return existing;
  }
  const dayPrefix = splitPrefix(input.text);
  const due = /^\s*\d{4}-\d{2}-\d{2}:/.test(input.text) ? dayPrefix.when?.due : undefined;
  const { text, priority: inText } = splitPriorityToken(due ? dayPrefix.text : input.text);
  const priority = input.priority ?? inText;
  const created = localStamp(input.createdAt ?? nowStamp()).slice(0, 16);
  const stamp = created.replace(":", "").replace("T", "-");
  const rel = uniquePath(root, "inbox", `${stamp}-${slugify(text.split("\n")[0], 40)}`);
  const meta: Meta = { type: "Capture", created };
  if (input.clientId) meta.client_id = input.clientId;
  const system = input.tags?.filter(isSystemTag) ?? [];
  if (system.length) meta.tags = system;
  if (input.area) meta.area = input.area;
  if (priority) meta.priority = priority;
  if (due) meta.day = due;
  if (input.by && !isOwnerWriter(input.by)) meta.generated = { by: input.by, at: created };
  Object.assign(meta, filled({ from: input.from, toward: input.toward }));
  const note = writeNote(root, rel, meta, withPickedTags(text, input.tags?.filter((t) => !isSystemTag(t))));
  log(root, `added ${rel}`);
  return note;
}

export interface Draft {
  rel: string;
  meta: Meta;
  body: string;
}

export function draftNote(root: string, type: string, title: string, extra: Meta = {}): Draft {
  const schema = loadSchema(root);
  const folder = schema.types[type];
  if (!folder) throw new Error(`unknown type ${type}. Use one of: ${Object.keys(schema.types).join(", ")}`);
  const tpl = join(root, DIRS.templates, `${type.toLowerCase()}.md`);
  const { meta, body } = existsSync(tpl) ? parse(readFileSync(tpl, "utf8")) : { meta: { type } as Meta, body: "" };
  const at = nowStamp();
  const filled: Meta = { ...meta, type, title, ...extra };
  if (!filled.description) filled.description = "";
  if (Array.isArray(meta.areas) && extra.area) {
    filled.areas = [String(extra.area)];
    delete filled.area;
  }
  const rel = uniquePath(root, folder, slugify(title));
  return { rel, meta: filled, body: body.replaceAll("{{title}}", title).replaceAll("{{date}}", at) };
}

export interface Alongside {
  paths: string[];
  run: () => void;
}

export function writeDraft(root: string, d: Draft, alongside?: Alongside): Note {
  changeFiles(root, [d.rel, ...(alongside?.paths ?? [])], `created ${d.rel}`, () => {
    writeAtomic(join(root, d.rel), dump(d.meta, d.body));
    alongside?.run();
  });
  return readNote(root, d.rel);
}

export const newNote = (root: string, type: string, title: string, extra: Meta = {}): Note => writeDraft(root, draftNote(root, type, title, extra));


export function ruleTags(text: string, schema: Schema): string[] {
  const found = new Set<string>();
  const lower = text.toLowerCase();
  for (const rule of schema.rules) {
    const hit = rule.match.some((word) => new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRegex(word.toLowerCase())}($|[^\\p{L}\\p{N}])`, "u").test(lower));
    if (hit) for (const tag of rule.tags) if (schema.tags.has(tag)) found.add(tag);
  }
  return [...found];
}

export function tagInbox(root: string, dryRun = false): { path: string; added: string[] }[] {
  const schema = loadSchema(root);
  const out: { path: string; added: string[] }[] = [];
  for (const note of loadAll(root).filter((n) => folderOf(n) === "inbox" && !n.error)) {
    const added = ruleTags(`${note.meta.title ?? ""} ${note.body}`, schema).filter((t) => !hasTag(note, t));
    if (!added.length) continue;
    out.push({ path: note.path, added });
    if (!dryRun) {
      writeNote(root, note.path, note.meta, added.reduce(bodyWithTag, note.body));
      log(root, `tagged ${note.path}: ${added.join(", ")}`);
    }
  }
  return out;
}


export type SortResult = { path: string; to?: string; reason?: string };

function sortOne(root: string, n: Note, schema: Schema, dryRun = false): SortResult {
  const type = typeOf(n);
  if (!type || type === "Capture") return { path: n.path, reason: "still a Capture (set a type first)" };
  const folder = schema.types[type];
  if (!folder) return { path: n.path, reason: `unknown type ${type}` };
  if (folder === "inbox") return { path: n.path, reason: "type stays in inbox" };
  if (!n.meta.title || !n.meta.description) return { path: n.path, reason: "needs a title and a description" };
  const to = uniquePath(root, folder, slugify(String(n.meta.title)));
  if (!dryRun) {
    moveNote(root, n.path, to, n.meta, n.body);
    log(root, `filed ${n.path} → ${to}`);
  }
  return { path: n.path, to };
}

export function sortInbox(root: string, dryRun = false): SortResult[] {
  const schema = loadSchema(root);
  return loadAll(root)
    .filter((n) => folderOf(n) === "inbox")
    .map((n) => sortOne(root, n, schema, dryRun));
}


const OUTCOMES = ["today", "date", "someday", "waiting", "keep", "drop"] as const;
export type Outcome = (typeof OUTCOMES)[number];

export interface TriageDecision {
  outcome: Outcome;
  type?: string;
  area?: string;
  title?: string;
  description?: string;
  due?: string;
  keepCapture?: boolean;
}

export function applyTriage(root: string, path: string, d: TriageDecision): SortResult {
  const note = readNote(root, path);
  const meta: Meta = { ...note.meta, outcome: d.outcome };
  if (d.type) meta.type = d.type;
  if (d.area) meta.area = d.area;
  if (d.title) meta.title = d.title;
  if (d.description) meta.description = d.description;
  if (d.due) meta.due = d.due;
  if (d.outcome === "drop") {
    const to = uniquePath(root, DIRS.archive, slugify(String(meta.title ?? note.path.split("/").pop()!.replace(/\.md$/, ""))));
    moveNote(root, note.path, to, note.error ? note.meta : meta, note.body);
    log(root, `dropped ${note.path} → ${to}`);
    return { path, to };
  }
  writeNote(root, note.path, meta, note.body);
  log(root, `triaged ${note.path}: ${d.outcome}`);
  if (d.keepCapture) return { path };
  return sortOne(root, readNote(root, note.path), loadSchema(root));
}


const AREA_QUESTIONS = [
  "What is going on here right now?",
  "What has a date or a deadline?",
  "What worries you most about it?",
  "Who else is involved?",
  'What would "handled" look like?',
];

export function brainDump(root: string, text: string, opts: { single?: boolean; area?: string } = {}): Note[] {
  const tags = ["intake"];
  if (opts.single) return [capture(root, { text, tags, area: opts.area })];
  return text
    .split("\n")
    .map((l) => l.replace(/^\s*([-*•]|\d+[.)])\s+/, "").trim())
    .filter(Boolean)
    .map((line) => capture(root, { text: line, tags, area: opts.area }));
}

export function saveAreaIntake(root: string, area: string, answers: string[]): Note {
  const rel = `areas/${area}.md`;
  if (!existsSync(join(root, rel))) throw new Error(`no area note at ${rel}`);
  const n = readNote(root, rel);
  const block = [`## Intake ${today()}`, "", ...AREA_QUESTIONS.flatMap((q, i) => [`**${q}**`, "", (answers[i] ?? "").trim() || "_No answer._", ""])].join("\n");
  const note = writeNote(root, rel, n.meta, `${n.body.trimEnd()}\n\n${block}`);
  log(root, `area intake for ${area}`);
  return note;
}
