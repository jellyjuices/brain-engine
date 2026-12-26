import { existsSync } from "node:fs";
import { join } from "node:path";
import { type Meta, parse } from "../../core/notes.ts";
import { loadAll, readNote, writeNote } from "../../core/files.ts";
import { changeFiles } from "../../core/log.ts";
import { loadSchema } from "../../core/schema.ts";
import { HttpError, MAX_FILE } from "../server-auth.ts";
import { afterWrite, type Ctx, fileText, fullNoteJson, safeNotePath, text } from "../server-context.ts";
import type { ForcePushResponse } from "../api-types.ts";

const FRONT_MATTER_START = /^---\r?\n/;

function titleFromPath(path: string): string {
  const name = path.slice(path.lastIndexOf("/") + 1, -3).replace(/-/g, " ");
  return name.charAt(0).toUpperCase() + name.slice(1);
}

function metaForNew(root: string, path: string): Meta {
  const folder = path.slice(0, path.indexOf("/"));
  const type = Object.entries(loadSchema(root).types).find(([, f]) => f === folder)?.[0];
  return { ...(type && { type }), title: titleFromPath(path), description: "Added from your device." };
}

function serverMeta(root: string, path: string): Meta {
  const current = parse(fileText(root, path));
  if (current.error) throw new HttpError(400, `The top part of the note on your home server has an error: ${current.error}`);
  return { ...current.meta };
}

export function forcePushRoute(c: Ctx): ForcePushResponse {
  const path = safeNotePath(text(c.body.path, "path")!, true);
  const body = text(c.body.body, "body", false) ?? "";
  if (Buffer.byteLength(body) > MAX_FILE) throw new HttpError(413, "A note can be 60 KB at most.");
  if (FRONT_MATTER_START.test(body)) throw new HttpError(400, "The text of a note cannot start with a line of ---.");
  const existed = existsSync(join(c.root, path));
  const meta = existed ? serverMeta(c.root, path) : metaForNew(c.root, path);
  const message = existed ? `force push: replaced ${path}` : `force push: added ${path} again`;
  afterWrite(c.root, () => changeFiles(c.root, [path], message, () => void writeNote(c.root, path, meta, body)));
  return { ...fullNoteJson(c.root, loadAll(c.root), readNote(c.root, path)), replaced: existed };
}
