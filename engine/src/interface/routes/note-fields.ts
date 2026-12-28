import { existsSync } from "node:fs";
import { join } from "node:path";
import { isDay } from "../../../shared/todos/index.ts";
import { readNote } from "../../core/files.ts";
import { type Meta, type Note, str, today, typeOf } from "../../core/notes.ts";
import { HttpError } from "../server-auth.ts";
import { safeNotePath } from "../server-context.ts";

export function editDate(raw: unknown, current: Note): string | undefined {
  if (raw === undefined) return undefined;
  if (typeOf(current) !== "Journal") throw new HttpError(400, "Only a journal entry has a date to change here.");
  if (!isDay(raw)) throw new HttpError(400, `"date" must look like 2026-11-05.`);
  if (raw > today()) throw new HttpError(400, `"date" must be today or earlier.`);
  return raw;
}

export function withDate(meta: Meta, date: string | undefined): Meta {
  if (!date) return meta;
  const [oldDay = "", time] = (str(meta.date) ?? "").split("T");
  const autoWords = `Journal for ${oldDay} ${time}.`;
  const description = time && meta.description === autoWords ? { description: `Journal for ${date} ${time}.` } : {};
  return { ...meta, ...description, date: time ? `${date}T${time}` : date };
}

export function editRelated(root: string, raw: unknown, current: Note): Note | null | undefined {
  if (raw === undefined) return undefined;
  if (typeof raw !== "string") throw new HttpError(400, `"related" must be a note path, or empty for no link.`);
  if (!raw) return null;
  const path = safeNotePath(raw, true);
  if (path === current.path) throw new HttpError(400, "A note cannot link to itself.");
  if (!existsSync(join(root, path))) throw new HttpError(400, `No note at ${path}.`);
  return readNote(root, path);
}
