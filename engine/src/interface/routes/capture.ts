import { captureText } from "../../todos/absorb.ts";
import { BIT_KINDS, type SortBit, sortBits, whenFrom } from "../../capture/file.ts";
import { GENERAL } from "../../capture/picked.ts";
import { isTagWord } from "../../../shared/tags/index.ts";
import { isPriority, type Priority } from "../../../shared/line/index.ts";
import { guessItem, hasTagAndWhen, saveItem, type PendingItem } from "../../capture/pull.ts";
import { routeEmbedder } from "../../core/search.ts";
import { loadAll } from "../../core/files.ts";
import { cachedGuess } from "../../sort/guess-cache.ts";
import { helperConfig } from "../../helper/config.ts";
import { withGroups } from "../../helper/groups.ts";
import { jobsForLinks } from "../../helper/queue.ts";
import type { Embedder } from "../../core/embed.ts";
import { folderOf, type Note, str } from "../../core/notes.ts";
import { isOwnerWriter } from "../../core/owner.ts";
import type { AddRequest, AddResponse, SortResponse, UnsortedItem, UnsortedResponse } from "../api-types.ts";
import { addJournalEntry, isJournalPath, sortJournalRoute, waitingItems } from "./journal.ts";
import { HttpError, MAX_CAPTURE } from "../server-auth.ts";
import { afterWrite, asUserError, type Ctx, existingNote, safeNotePath, text, textList } from "../server-context.ts";
import { clearDraft } from "./drafts.ts";
import { newSubjectOf } from "./sort-new.ts";

const AGENT_BY = "agent";
const ADD_KINDS = ["todo", "journal", "fact", "feeling"];

function writer(c: Ctx): string | undefined {
  if (c.caller !== "agent") return undefined;
  const by = text(c.body.by, "by", false)?.trim();
  return by && !isOwnerWriter(by) ? by : AGENT_BY;
}

const notePaths = (v: unknown, name: string) => textList(v, name)?.map((p) => safeNotePath(p, true));

function priorityOf(raw: unknown): Priority | undefined {
  const value = text(raw, "priority", false);
  if (value === undefined || isPriority(value)) return value;
  throw new HttpError(400, `"priority" must be high or low.`);
}

export const addRoute = (c: Ctx) => add(c, false);

export const appAddRoute = (c: Ctx) => add(c, true);

function addJournalKind(c: Ctx, t: string, clientId: string): AddResponse {
  const r = addJournalEntry(c, { text: t, client_id: clientId, created_at: text(c.body.created_at, "created_at", false), title: text(c.body.title, "title", false), by: writer(c) });
  clearDraft(c.root, c.body.draft_id);
  return { ...r, client_id: clientId };
}

function validateAdd(c: Ctx, t: string, clientId: string, kind: string | undefined): void {
  if (kind && !ADD_KINDS.includes(kind)) throw new HttpError(400, `"kind" must be one of: ${ADD_KINDS.join(", ")}.`);
  if (kind === "journal") {
    const jr = addJournalKind(c, t, clientId);
    clearDraft(c.root, c.body.draft_id);
    throw jr;
  }
  const when = text(c.body.when, "when", false);
  if (when && !whenFrom(when)) throw new HttpError(400, `"when" is not a day I know.`);
  const into = text(c.body.into, "into", false);
  if (kind === "fact" || kind === "feeling") {
    if (!into) throw new HttpError(400, `A ${kind} needs "into".`);
    existingNote(c.root, safeNotePath(into, true));
  }
  const from = text(c.body.from, "from", false);
  if (from) {
    existingNote(c.root, safeNotePath(from, false));
  }
  const bad = textList(c.body.tags, "tags")?.find((t) => !isTagWord(t));
  if (bad !== undefined) throw new HttpError(400, `"${bad}" is not a tag. Use letters, numbers and dashes.`);
}

async function add(c: Ctx, hold: boolean): Promise<AddResponse> {
  const t = text(c.body.text, "text")!.trim();
  if (!t) throw new HttpError(400, `Missing "text".`);
  if (Buffer.byteLength(t) > MAX_CAPTURE) throw new HttpError(413, "A capture can be 64 KB at most.");
  const clientId = text(c.body.client_id, "client_id")!;
  try {
    validateAdd(c, t, clientId, text(c.body.kind, "kind", false));
  } catch (e) {
    if (e && typeof e === "object" && "path" in e && "client_id" in e && "saved" in e) {
      return e as AddResponse;
    }
    throw e;
  }
  const kind = text(c.body.kind, "kind", false);
  const when = text(c.body.when, "when", false);
  const into = text(c.body.into, "into", false);
  const priority = priorityOf(c.body.priority);
  const side = typeof c.body.about === "string" ? c.body.about.trim() || undefined : undefined;
  const item = makeItem(c, t, clientId, kind, when, into, priority, side);
  const holdIt = hold && !kind && !hasTagAndWhen(item);
  const guess = holdIt ? undefined : await guessItem(c.root, item, await routeEmbedder(c.root));
  const { saved, path } = afterWrite(c.root, () => saveItem(c.root, item, guess, holdIt));
  jobsForLinks(c.root, path, t);
  clearDraft(c.root, c.body.draft_id);
  return { path, client_id: clientId, saved };
}

function makeItem(
  c: Ctx,
  t: string,
  clientId: string,
  kind: string | undefined,
  when: string | undefined,
  into: string | undefined,
  priority: Priority | undefined,
  side: string | undefined,
): PendingItem {
  return {
    client_id: clientId,
    text: t,
    tags: textList(c.body.tags, "tags"),
    created_at: text(c.body.created_at, "created_at", false),
    into,
    kind: kind as "todo" | "fact" | "feeling" | undefined,
    when,
    side,
    about: side ? undefined : notePaths(c.body.about, "about"),
    people: notePaths(c.body.people, "people"),
    by: writer(c),
    priority,
    from: text(c.body.from, "from", false),
  };
}

export function inboxPath(raw: unknown, name: string): string {
  const path = safeNotePath(text(raw, name)!, true);
  if (!path.startsWith("inbox/")) throw new HttpError(400, "That is not in the inbox.");
  return path;
}

function whenOf(raw: unknown, name: string) {
  const when = whenFrom(text(raw, name)!);
  if (!when) throw new HttpError(400, `"${name}" is not a day I know.`);
  return when;
}

function bitsOf(c: Ctx): SortBit[] {
  const raw = c.body.bits;
  if (raw === undefined) {
    const picked = typeof c.body.into === "string" ? c.body.into.trim() : "";
    if (c.body.done !== undefined && typeof c.body.done !== "boolean") throw new HttpError(400, `"done" must be true or false.`);
    return [{ into: picked ? safeNotePath(picked, true) : GENERAL, when: whenOf(c.body.when, "when"), done: c.body.done === true, happened: text(c.body.happened, "happened", false) }];
  }
  if (!Array.isArray(raw) || !raw.length) throw new HttpError(400, `"bits" must be a list with at least one line.`);
  return raw.map((b: Record<string, unknown>, i) => {
    if (!b || typeof b !== "object") throw new HttpError(400, `"bits" ${i + 1} must be an object.`);
    return { into: safeNotePath(text(b.into, "into")!, true), when: whenOf(b.when, "when"), text: text(b.text, "text", false), with: notePaths(b.with, "with"), re: notePaths(b.re, "re"), kind: kindOf(b.kind), about: text(b.about, "about", false) };
  });
}

function kindOf(raw: unknown): SortBit["kind"] {
  const kind = text(raw, "kind", false);
  if (kind === undefined) return undefined;
  if (!(BIT_KINDS as readonly string[]).includes(kind)) throw new HttpError(400, `"kind" must be one of: ${BIT_KINDS.join(", ")}.`);
  return kind as SortBit["kind"];
}

export function sortRoute(c: Ctx): SortResponse {
  if (c.body.more !== undefined && typeof c.body.more !== "boolean") throw new HttpError(400, `"more" must be true or false.`);
  const more = c.body.more === true;
  if (isJournalPath(c.body.path)) {
    if (c.body.new !== undefined) throw new HttpError(400, `A new subject works for a capture only.`);
    const r = sortJournalRoute(c, c.body.path, bitsOf(c), more);
    clearDraft(c.root, c.body.draft_id);
    return r;
  }
  if (more) throw new HttpError(400, `"more" works for a journal only.`);
  const path = inboxPath(c.body.path, "path");
  const fresh = newSubjectOf(c);
  const bits = fresh ? [{ into: fresh.into, when: whenOf(c.body.when, "when") }] : bitsOf(c);
  existingNote(c.root, path);
  for (const b of bits) if (b.into !== fresh?.draft?.rel) existingNote(c.root, b.into);
  const r = afterWrite(c.root, () => asUserError(() => sortBits(c.root, loadAll(c.root), path, bits, fresh?.draft)));
  clearDraft(c.root, c.body.draft_id);
  return { into: r.into[0], filed: r.into, deleted: r.deleted };
}

async function guessed(c: Ctx, notes: Note[], embedder: Embedder | null, note: Note): Promise<UnsortedItem> {
  const item: UnsortedItem = { path: note.path, created: str(note.meta.created), text: captureText(note), kind: "capture" };
  if (c.caller === "agent") return item;
  try {
    const guess = await cachedGuess(c.root, notes, note, item.text, embedder);
    if (!guess.into) return item;
    return { ...item, guess: { into: guess.into, how: guess.how, sure: guess.sure } };
  } catch {
    return item;
  }
}

async function captureRows(c: Ctx, notes: Note[]): Promise<UnsortedItem[]> {
  const embedder = c.caller === "agent" ? null : await routeEmbedder(c.root).catch(() => null);
  const rows: UnsortedItem[] = [];
  for (const note of notes.filter((n) => folderOf(n) === "inbox")) rows.push(await guessed(c, notes, embedder, note));
  return rows;
}

export async function unsortedRoute(c: Ctx): Promise<UnsortedResponse> {
  const notes = loadAll(c.root);
  const rows = [...(await captureRows(c, notes)), ...waitingItems(notes)];
  const shown = c.caller === "agent" ? rows : withGroups(c.root, rows, !!helperConfig());
  const items = shown.sort((a, b) => (a.created ?? "").localeCompare(b.created ?? ""));
  return { count: items.length, items };
}
