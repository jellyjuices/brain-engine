import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import type { IncomingMessage } from "node:http";
import { join, sep } from "node:path";
import { buildCard, isSubject } from "../reports/card.ts";
import { DIRS, type Note, NOTE_DIRS, summary } from "../core/notes.ts";
import { aiView } from "../core/ai-view.ts";
import { noteText, readNote } from "../core/files.ts";
import { runsInBackground } from "../core/job-control.ts";
import { backlinks } from "../reports/find.ts";
import { updateIndex } from "../core/search.ts";
import { HttpError, MAX_BODY, MAX_FILE } from "./server-auth.ts";
import type { Caller } from "./api-types.ts";

const hash = (text: string) => createHash("sha256").update(text).digest("hex");
export const fileText = (root: string, path: string) => readFileSync(join(root, path), "utf8");

const TALKS = "sources/intake";
const CLOSED = "That folder is not open to your devices.";

function cleanPath(raw: string): string {
  let path: string;
  try {
    path = decodeURIComponent(raw);
  } catch {
    throw new HttpError(400, "That path is not valid.");
  }
  const parts = path.split("/");
  const bad = !path || path.includes("\0") || path.includes("\\") || path.startsWith("/") || !path.endsWith(".md") || parts.length < 2;
  if (bad || parts.some((p, i) => !p || p === "." || p === ".." || (p.startsWith(".") && !(i === 0 && p === DIRS.archive)))) throw new HttpError(400, "That path is not valid.");
  return path;
}

export function safeNotePath(raw: string, write: boolean): string {
  const path = cleanPath(raw);
  const parts = path.split("/");
  if (!NOTE_DIRS.includes(parts[0])) throw new HttpError(403, CLOSED);
  if (write && parts[0] === DIRS.archive) throw new HttpError(403, "Archived notes are read only.");
  return path;
}

const inTalks = (root: string, path: string) => !existsSync(join(root, path)) || realpathSync(join(root, path)).startsWith(join(realpathSync(root), TALKS) + sep);

export function readableNotePath(c: Ctx, raw: string): string {
  const path = cleanPath(raw);
  if (!path.startsWith(`${TALKS}/`)) return safeNotePath(raw, false);
  if (c.caller !== "owner" || !inTalks(c.root, path)) throw new HttpError(403, CLOSED);
  return path;
}

export function existingNote(root: string, path: string): Note {
  if (!existsSync(join(root, path))) throw new HttpError(404, `No note at ${path}.`);
  return readNote(root, path);
}

export const noteHash = (root: string, path: string): string => hash(aiView() ? noteText(root, path) : fileText(root, path));

export function noteJson(root: string, n: Note) {
  return { ...summary(n), meta: n.meta, body: n.body, hash: noteHash(root, n.path) };
}

export function fullNoteJson(root: string, notes: Note[], n: Note) {
  const card = isSubject(n) ? buildCard(root, notes, n) : undefined;
  return { ...noteJson(root, n), backlinks: backlinks(notes, n.path), ...(card && { card }) };
}

export interface Ctx {
  root: string;
  url: URL;
  body: Record<string, unknown>;
  caller?: Caller;
  agentFile?: string;
  req?: IncomingMessage;
  stopAfterAnswer?: () => void;
}

export function textList(v: unknown, name: string): string[] | undefined {
  if (v === undefined || v === null) return undefined;
  if (!Array.isArray(v) || !v.every((x) => typeof x === "string")) throw new HttpError(400, `"${name}" must be a list of text.`);
  return v;
}

export const text = (v: unknown, name: string, required = true): string | undefined => {
  if (v === undefined || v === null || v === "") {
    if (required) throw new HttpError(400, `Missing "${name}".`);
    return undefined;
  }
  if (typeof v !== "string") throw new HttpError(400, `"${name}" must be text.`);
  return v;
};

const DAY = /^\d{4}-\d{2}-\d{2}$/;

export function dayAndText(body: Record<string, unknown>, what: string): { date: string; text: string } {
  const date = text(body.date, "date")!.trim();
  if (!DAY.test(date) || Number.isNaN(Date.parse(date))) throw new HttpError(400, `"date" must look like 2026-11-05.`);
  const entry = text(body.text, "text")!;
  if (!entry.trim()) throw new HttpError(400, `Missing "text".`);
  if (Buffer.byteLength(entry) > MAX_FILE) throw new HttpError(413, `${what} can be 60 KB at most.`);
  return { date, text: entry };
}

export function asUserError<T>(fn: () => T): T {
  try {
    return fn();
  } catch (err) {
    if (err instanceof HttpError) throw err;
    throw new HttpError(400, (err as Error).message);
  }
}

export function afterWrite<T>(root: string, fn: () => T): T {
  const result = fn();
  updateIndex(root);
  refreshMenuBar();
  return result;
}

function refreshMenuBar(): void {
  if (!runsInBackground()) return;
  execFile("open", ["-g", "swiftbar://refreshplugin?plugin=brain.5m.sh"], () => {});
}

export async function readBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > MAX_BODY) throw new HttpError(413, "That is too big. The limit is 256 KB.");
    chunks.push(chunk as Buffer);
  }
  if (!size) return {};
  try {
    const body: unknown = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (body && typeof body === "object" && !Array.isArray(body)) return body as Record<string, unknown>;
  } catch {}
  throw new HttpError(400, "The body must be a JSON object.");
}
