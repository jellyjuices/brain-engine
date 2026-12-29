import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { randomBytes } from "node:crypto";
import { HttpError } from "../interface/server-auth.ts";
import { refuseAgentWrite } from "./agent-writes.ts";
import { aiView, isHiddenPath } from "./ai-view.ts";
import { brainHome, dump, extractLinks, type Meta, type Note, NOTE_DIRS, parse, today } from "./notes.ts";

export function statMtime(root: string, rel: string): number {
  return statSync(join(root, rel)).mtimeMs;
}

function noteFrom(rel: string, text: string, mtime: number): Note {
  const { meta, body, error } = parse(text);
  return { path: rel, meta, body, mtime, links: extractLinks(rel, body), error, ...(error && { raw: text }) };
}

interface Seen {
  note: Note;
  text: string;
}

function seen(root: string, rel: string): Seen | undefined {
  const text = readFileSync(join(root, rel), "utf8");
  const note = noteFrom(rel, text, statMtime(root, rel));
  const view = aiView();
  if (!view) return { note, text };
  if (view.hides(note)) return undefined;
  const shown = view.hide(rel, text);
  return { note: shown === text ? note : noteFrom(rel, shown, note.mtime), text: shown };
}

function needSeen(root: string, rel: string): Seen {
  const found = seen(root, rel);
  if (!found) throw new HttpError(404, `No note at ${rel}.`);
  return found;
}

export const readNote = (root: string, rel: string): Note => needSeen(root, rel).note;

export const noteText = (root: string, rel: string): string => needSeen(root, rel).text;

export const hasNote = (root: string, rel: string): boolean => existsSync(join(root, rel)) && (!aiView() || !!seen(root, rel));

function walk(dir: string, out: string[]) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    const p = join(dir, entry.name);
    if (entry.isDirectory()) walk(p, out);
    else if (entry.isFile() && entry.name.endsWith(".md")) out.push(p);
  }
}

export function notePaths(root = brainHome()): string[] {
  const out: string[] = [];
  for (const d of NOTE_DIRS) {
    const base = join(root, d);
    if (existsSync(base)) walk(base, out);
  }
  return out
    .map((p) => relative(root, p).split(sep).join("/"))
    .filter((rel) => !isHiddenPath(rel))
    .sort();
}

export function loadAll(root = brainHome()): Note[] {
  return notePaths(root).flatMap((rel) => seen(root, rel)?.note ?? []);
}

export function writeAtomic(path: string, given: string): void {
  refuseAgentWrite(path);
  const text = aiView()?.toWrite(path, given) ?? given;
  mkdirSync(dirname(path), { recursive: true });
  const tmp = join(dirname(path), `.tmp-${randomBytes(6).toString("hex")}`);
  try {
    writeFileSync(tmp, text, "utf8");
    renameSync(tmp, path);
  } catch (err) {
    if (existsSync(tmp)) unlinkSync(tmp);
    throw err;
  }
}

const TOP_PART = /^---\r?\n[\s\S]*?\r?\n---[^\n]*(?:\r?\n)*/;

export const brokenTop = (path: string): HttpError => new HttpError(400, `The top part of ${path} has an error, so nothing changed. Fix it on the home server first.`);

function underBrokenTop(raw: string, body: string): string {
  const top = raw.match(TOP_PART)![0];
  const eol = raw.includes("\r\n") ? "\r\n" : "\n";
  const gap = top.endsWith("\n") ? "" : eol + eol;
  return `${top}${gap}${body.trim()}\n`.replace(/\r?\n/g, eol);
}

function textOver(root: string, rel: string, meta: Meta, body: string): string {
  const old = hasNote(root, rel) ? readNote(root, rel) : undefined;
  if (old?.raw === undefined) return dump(meta, body);
  if (Object.keys(meta).length) throw brokenTop(rel);
  return body === old.body ? old.raw : underBrokenTop(old.raw, body);
}

function save(root: string, from: string, to: string, meta: Meta, body: string): Note {
  writeAtomic(join(root, to), textOver(root, from, meta, body));
  return readNote(root, to);
}

export const writeNote = (root: string, rel: string, meta: Meta, body: string): Note => save(root, rel, rel, meta, body);

export function moveNote(root: string, from: string, to: string, meta: Meta, body: string): Note {
  refuseAgentWrite(from);
  const note = save(root, from, to, meta, body);
  if (from !== to) unlinkSync(join(root, from));
  return note;
}

export function slugify(text: string, max = 60): string {
  const slug = text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
  return Array.from(slug).slice(0, max).join("").replace(/-+$/, "") || "note";
}

export function uniquePath(root: string, folder: string, slug: string): string {
  let rel = `${folder}/${slug}.md`;
  for (let suffix = 2; existsSync(join(root, rel)); suffix++) {
    if (!hasNote(root, rel)) return uniquePath(root, folder, `${slug}-${today()}`);
    rel = `${folder}/${slug}-${suffix}.md`;
  }
  return rel;
}
