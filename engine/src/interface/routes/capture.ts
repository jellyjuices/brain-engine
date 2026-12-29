import { captureText } from "../../todos/absorb.ts";
import { BIT_KINDS, type SortBit, sortBits, whenFrom } from "../../capture/file.ts";
import { GENERAL } from "../../capture/picked.ts";
import { guessItem, hasTagAndWhen, hasWhenAndRef, type PendingItem, saveItem } from "../../capture/pull.ts";
import { routeEmbedder } from "../../core/search.ts";
import { loadAll } from "../../core/files.ts";
import { holdsPrivateWord, lockedCheck } from "../../core/locked.ts";
import { cachedGuess } from "../../sort/guess-cache.ts";
import { helperConfig } from "../../helper/config.ts";
import { withGroups } from "../../helper/groups.ts";
import { jobsForLinks } from "../../helper/queue.ts";
import type { Embedder } from "../../core/embed.ts";
import { folderOf, type Note, str } from "../../core/notes.ts";
import type { AddResponse, SortResponse, UnsortedItem, UnsortedResponse } from "../api-types.ts";
import { addItem, addKind, addText, noteList, writer } from "./add-item.ts";
import { addJournalEntry, isJournalPath, sortJournalRoute, waitingItems } from "./journal.ts";
import { HttpError } from "../server-auth.ts";
import { afterWrite, asUserError, type Ctx, existingNote, safeNotePath, text } from "../server-context.ts";
import { clearDraft } from "./drafts.ts";
import { newSubjectOf } from "./sort-new.ts";

export const addRoute = (c: Ctx) => add(c, false);

export const appAddRoute = (c: Ctx) => add(c, true);

function addJournalKind(c: Ctx, t: string, clientId: string): AddResponse {
  const r = addJournalEntry(c, { text: t, client_id: clientId, created_at: text(c.body.created_at, "created_at", false), title: text(c.body.title, "title", false), by: writer(c) });
  clearDraft(c.root, c.body.draft_id);
  return { ...r, client_id: clientId };
}

const waits = (c: Ctx, item: PendingItem) => !hasTagAndWhen(item) && !hasWhenAndRef(loadAll(c.root), item);

const embedderFor = async (root: string, said: string): Promise<Embedder | null> => (holdsPrivateWord(said) ? null : routeEmbedder(root));

async function add(c: Ctx, hold: boolean): Promise<AddResponse> {
  const t = addText(c);
  const clientId = text(c.body.client_id, "client_id")!;
  const kind = addKind(c);
  if (kind === "journal") return addJournalKind(c, t, clientId);
  const item = addItem(c, t, clientId, kind);
  const holdIt = hold && !kind && waits(c, item);
  const guess = holdIt ? undefined : await guessItem(c.root, item, await embedderFor(c.root, t));
  const { saved, path } = afterWrite(c.root, () => saveItem(c.root, item, guess, holdIt));
  jobsForLinks(c.root, path, t);
  clearDraft(c.root, c.body.draft_id);
  return { path, client_id: clientId, saved };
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
    return { into: safeNotePath(text(b.into, "into")!, true), when: whenOf(b.when, "when"), text: text(b.text, "text", false), with: noteList(b.with, "with"), re: noteList(b.re, "re"), kind: kindOf(b.kind), about: text(b.about, "about", false) };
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
    if (c.body.new !== undefined) throw new HttpError(400, "A new subject works for an Inbox item only.");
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
  const isLocked = lockedCheck();
  const rows: UnsortedItem[] = [];
  for (const note of notes.filter((n) => folderOf(n) === "inbox")) rows.push(await guessed(c, notes, isLocked(note) ? null : embedder, note));
  return rows;
}

export async function unsortedRoute(c: Ctx): Promise<UnsortedResponse> {
  const notes = loadAll(c.root);
  const rows = [...(await captureRows(c, notes)), ...waitingItems(notes)];
  const shown = c.caller === "agent" ? rows : withGroups(c.root, rows, !!helperConfig());
  const items = shown.sort((a, b) => (a.created ?? "").localeCompare(b.created ?? ""));
  return { count: items.length, items };
}
