import { applyTriage, newNote } from "../capture/actions.ts";
import { dump, type Meta, type Note, parse, typeOf } from "../core/notes.ts";
import { loadAll, readNote, writeNote } from "../core/files.ts";
import { pastTexts, undoLast } from "../core/log.ts";
import { loadSchema } from "../core/schema.ts";
import { withGoalStatus } from "../core/goal-state.ts";
import { statusChoices } from "../core/schema-kinds.ts";
import { move } from "../todos/verbs.ts";
import { change } from "../todos/undo.ts";
import { dropDone, editTodoText, reopen } from "../todos/reopen.ts";
import { skip, stopRepeat } from "../todos/repeat.ts";
import { inboxPath } from "./routes/capture.ts";
import { goalPath } from "./routes/goals.ts";
import { alreadyFiled, phoneMark } from "../capture/pull.ts";
import { editDate, editRelated, withDate } from "./routes/note-fields.ts";
import { withRelated } from "../todos/related.ts";
import { towardGoal } from "../todos/goal-targets.ts";
import { priorityTodo } from "../todos/priority.ts";
import { jobsForAsks } from "../helper/worker.ts";
import { doneWith, dropWith } from "../todos/wrapup.ts";
import { HttpError, MAX_FILE } from "./server-auth.ts";
import { afterWrite, asUserError, type Ctx, existingNote, fileText, fullNoteJson, hash, safeNotePath, text, textList } from "./server-context.ts";

const BIRTHDAY = /^\d{4}-\d{2}-\d{2}$/;

function birthdayOf(raw: unknown): string | undefined {
  const b = text(raw, "birthday", false)?.trim();
  if (!b) return undefined;
  if (!BIRTHDAY.test(b) || Number.isNaN(Date.parse(b))) throw new HttpError(400, `"birthday" must look like 1990-05-04.`);
  return b;
}

export function addPerson(c: Ctx) {
  const name = text(c.body.name, "name")!.trim().replace(/\s+/g, " ");
  if (!name) throw new HttpError(400, `Missing "name".`);
  if (name.length > 80) throw new HttpError(400, "A name can be 80 characters at most.");
  const birthday = birthdayOf(c.body.birthday);
  const description = text(c.body.description, "description", false)?.trim().slice(0, 150) || "Added from your device.";
  const same = loadAll(c.root).find((n) => n.meta.type === "Person" && String(n.meta.title ?? "").toLowerCase() === name.toLowerCase());
  if (same) return { path: same.path, created: false };
  const note = afterWrite(c.root, () => newNote(c.root, "Person", name, { description, ...(birthday && { birthday }) }));
  return { path: note.path, created: true };
}

const SUBJECT_TYPES = ["Place", "Thing"];

export function addSubject(c: Ctx) {
  const type = text(c.body.type, "type")!;
  if (!SUBJECT_TYPES.includes(type)) throw new HttpError(400, `"type" must be Place or Thing.`);
  const name = text(c.body.name, "name")!.trim().replace(/\s+/g, " ");
  if (!name) throw new HttpError(400, `Missing "name".`);
  if (name.length > 80) throw new HttpError(400, "A name can be 80 characters at most.");
  const same = loadAll(c.root).find((n) => n.meta.type === type && String(n.meta.title ?? "").toLowerCase() === name.toLowerCase());
  if (same) return { path: same.path, created: false };
  const note = afterWrite(c.root, () => newNote(c.root, type, name, { description: "Added from your device." }));
  return { path: note.path, created: true };
}

const FILE_ASKS = ["split", "intake", "enrich"];

export function addFile(c: Ctx) {
  const title = text(c.body.title, "title")!.trim().replace(/\s+/g, " ");
  if (!title) throw new HttpError(400, `Missing "title".`);
  if (title.length > 120) throw new HttpError(400, "A title can be 120 characters at most.");
  const body = text(c.body.text, "text")!;
  if (Buffer.byteLength(body) > MAX_FILE) throw new HttpError(413, "A file can be 60 KB at most.");
  const asks = textList(c.body.asks, "asks") ?? [];
  const odd = asks.find((a) => !FILE_ASKS.includes(a));
  if (odd) throw new HttpError(400, `"asks" must be from: ${FILE_ASKS.join(", ")}.`);
  const same = loadAll(c.root).find((n) => n.meta.type === "Note" && String(n.meta.title ?? "") === title && n.body.trim() === body.trim());
  if (same) return { path: same.path, created: false };
  const made = afterWrite(c.root, () => {
    const note = newNote(c.root, "Note", title, { description: `Resource added from your device: ${title}`.slice(0, 150), tags: ["reference"], ...(asks.length && { asks }) });
    return writeNote(c.root, note.path, note.meta, `${body.trimEnd()}\n`);
  });
  const jobs = jobsForAsks(c.root, made.path, asks);
  return { path: made.path, created: true, ...(jobs.length && { jobs }) };
}

export function inboxDrop(c: Ctx) {
  const path = inboxPath(c.body.path, "path");
  existingNote(c.root, path);
  return afterWrite(c.root, () => asUserError(() => applyTriage(c.root, path, { outcome: "drop" })));
}

export function setBirthday(c: Ctx) {
  const path = safeNotePath(text(c.body.path, "path")!, true);
  const birthday = birthdayOf(c.body.birthday);
  if (!birthday) throw new HttpError(400, `Missing "birthday".`);
  const note = existingNote(c.root, path);
  if (note.meta.type !== "Person") throw new HttpError(400, "Only a Person has a birthday.");
  afterWrite(c.root, () => change(c.root, path, `birthday: ${path}`, () => void writeNote(c.root, path, { ...note.meta, birthday }, note.body)));
  return fullNoteJson(c.root, loadAll(c.root), readNote(c.root, path));
}

export const doneRoute = (c: Ctx) =>
  afterWrite(c.root, () => asUserError(() => doneWith(c.root, text(c.body.ref, "ref")!, { happened: text(c.body.happened, "happened", false), follow_up: text(c.body.follow_up, "follow_up", false) })));

export const moveRoute = (c: Ctx) => afterWrite(c.root, () => asUserError(() => move(c.root, text(c.body.ref, "ref")!, text(c.body.when, "when")!, { who: text(c.body.who, "who", false), what: text(c.body.what, "what", false) })));

export const dropRoute = (c: Ctx) => afterWrite(c.root, () => asUserError(() => dropDone(c.root, text(c.body.ref, "ref")!) ?? dropWith(c.root, text(c.body.ref, "ref")!, text(c.body.why, "why", false))));

export const reopenRoute = (c: Ctx) => afterWrite(c.root, () => asUserError(() => reopen(c.root, text(c.body.ref, "ref")!)));

export const skipRoute = (c: Ctx) => afterWrite(c.root, () => asUserError(() => skip(c.root, text(c.body.ref, "ref")!)));

export const stopRepeatRoute = (c: Ctx) => afterWrite(c.root, () => asUserError(() => stopRepeat(c.root, text(c.body.ref, "ref")!)));

export function editTodoRoute(c: Ctx) {
  const ref = text(c.body.ref, "ref")!;
  if (c.body.priority !== undefined) {
    const level = text(c.body.priority, "priority")!;
    if (level !== "high" && level !== "normal" && level !== "low") throw new HttpError(400, `"priority" must be high, normal or low.`);
    return afterWrite(c.root, () => asUserError(() => priorityTodo(c.root, ref, level)));
  }
  if (c.body.toward === undefined) return afterWrite(c.root, () => asUserError(() => editTodoText(c.root, ref, text(c.body.text, "text")!)));
  const goal = goalPath(c.root, c.body.toward, "toward");
  return afterWrite(c.root, () => asUserError(() => towardGoal(c.root, ref, goal)));
}

export const undoRoute = (c: Ctx) => afterWrite(c.root, () => asUserError(() => undoLast(c.root, text(c.body.id, "id", false))));

function putsBack(root: string, path: string, body: unknown, tags: string[]): boolean {
  if (typeof body !== "string") return false;
  return pastTexts(root, path).map((past) => parse(past)).some((past) => past.body.trim() === body.trim() && String(past.meta.tags) === String(tags));
}

function editTags(root: string, path: string, { tags: raw, body }: Ctx["body"]): string[] | undefined {
  if (raw === undefined) return undefined;
  if (!Array.isArray(raw) || !raw.every((x) => typeof x === "string")) throw new HttpError(400, `"tags" must be a list of text.`);
  const allowed = loadSchema(root).tags;
  const unknown = raw.find((t) => !allowed.has(t));
  if (unknown !== undefined && !putsBack(root, path, body, raw)) throw new HttpError(400, `Unknown tag "${unknown}". Add it to .schema/tags.yaml first.`);
  return [...new Set(raw)];
}

function withTags(meta: Meta, tags: string[] | undefined): Meta {
  if (tags === undefined) return meta;
  const next: Meta = { ...meta, tags };
  if (!tags.length) delete next.tags;
  return next;
}

function editTitle(raw: unknown, current: Note): string | undefined {
  const title = text(raw, "title", false)?.trim().replace(/\s+/g, " ");
  if (title === undefined) return undefined;
  if (typeOf(current) === "Capture") throw new HttpError(400, "An Inbox add has no title. Sort it first.");
  if (title.length > 120) throw new HttpError(400, `"title" must be 1 to 120 characters.`);
  return title;
}

function editStatus(root: string, raw: unknown, current: Note): string | undefined {
  const status = text(raw, "status", false)?.trim();
  if (status === undefined) return undefined;
  const allowed = statusChoices(typeOf(current), loadSchema(root));
  if (!allowed.includes(status)) throw new HttpError(400, `"status" must be one of: ${allowed.join(", ")}.`);
  return status;
}

function withStatus(meta: Meta, status: string | undefined): Meta {
  if (!status || status === meta.status) return meta;
  return meta.type === "Goal" ? asUserError(() => withGoalStatus(meta, status)) : { ...meta, status };
}

export function editNote(c: Ctx, rawPath: string) {
  const path = safeNotePath(rawPath, true);
  const base = text(c.body.base, "base")!;
  const tags = editTags(c.root, path, c.body);
  const current = existingNote(c.root, path);
  const clientId = text(c.body.client_id, "client_id", false);
  if (clientId && alreadyFiled(c.root, clientId)) return fullNoteJson(c.root, loadAll(c.root), current);
  const typed = text(c.body.body, "body", false) ?? current.body;
  const title = editTitle(c.body.title, current);
  const status = editStatus(c.root, c.body.status, current);
  const date = editDate(c.body.date, current);
  const related = editRelated(c.root, c.body.related, current);
  const body = related === undefined ? typed : withRelated(path, typed, related);
  if (hash(fileText(c.root, path)) !== base) throw new HttpError(409, "This note changed since you read it.", { current: fullNoteJson(c.root, loadAll(c.root), current) });
  const meta = withStatus({ ...withDate(withTags(current.meta as Meta, tags), date), ...(title && { title }) }, status);
  const msg = `edit: ${path}${clientId ? ` ${phoneMark(clientId)}` : ""}`;
  const check = parse(dump(meta, body));
  if (check.error) throw new HttpError(400, check.error);
  if (dump(meta, body) !== dump(current.meta as Meta, current.body)) afterWrite(c.root, () => change(c.root, path, msg, () => void writeNote(c.root, path, meta, body)));
  return fullNoteJson(c.root, loadAll(c.root), readNote(c.root, path));
}
