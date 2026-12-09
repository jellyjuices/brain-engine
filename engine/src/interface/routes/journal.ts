import { addJournalNote, journalFor, sortJournal, waitingJournals } from "../../capture/journal.ts";
import type { SortBit } from "../../capture/file.ts";
import { alreadyFiled, phoneMark } from "../../capture/pull.ts";
import { loadAll } from "../../core/files.ts";
import { jobForJournal, jobsForLinks } from "../../helper/queue.ts";
import { needsCare } from "../../../shared/care/index.ts";
import { str, titleOf, type Note } from "../../core/notes.ts";
import type { UnsortedItem } from "../api-types.ts";
import { afterWrite, asUserError, type Ctx, dayAndText, existingNote, safeNotePath, text } from "../server-context.ts";

export const isJournalPath = (raw: unknown): raw is string => typeof raw === "string" && raw.startsWith("journal/");

export function addJournalEntry(c: Ctx, body: { text: string; client_id: string; created_at?: string; title?: string; by?: string }) {
  if (alreadyFiled(c.root, body.client_id)) return { saved: "skipped" as const, ...journalFor(c.root, phoneMark(body.client_id)) };
  const r = afterWrite(c.root, () => addJournalNote(c.root, loadAll(c.root), { text: body.text, at: body.created_at, title: body.title, by: body.by, tag: phoneMark(body.client_id) }));
  return { saved: r.created ? ("journal" as const) : ("skipped" as const), path: r.path, title: r.title, ...helperFor(c, r, body.text) };
}

function helperFor(c: Ctx, r: { created: boolean; path: string }, said: string): { job?: string; care?: true } {
  const care = needsCare(said);
  const job = r.created ? jobForJournal(c.root, r.path, care) : undefined;
  if (r.created) jobsForLinks(c.root, r.path, said);
  return { ...(job && { job }), ...(care && { care: true }) };
}

function aboutOf(c: Ctx): { title: string; path: string } | undefined {
  const raw = text(c.body.about, "about", false);
  if (!raw) return undefined;
  const note: Note = existingNote(c.root, safeNotePath(raw, true));
  return { title: titleOf(note), path: note.path };
}

export function addJournal(c: Ctx) {
  const { date, text: body } = dayAndText(c.body, "A journal entry");
  const clientId = text(c.body.client_id, "client_id", false);
  const prior = clientId && alreadyFiled(c.root, clientId) ? journalFor(c.root, phoneMark(clientId)) : undefined;
  if (prior) return { ...prior, created: false };
  const input = { text: body, day: date, at: text(c.body.created_at, "created_at", false), title: text(c.body.title, "title", false), about: aboutOf(c), ...(clientId && { tag: phoneMark(clientId) }) };
  const r = afterWrite(c.root, () => addJournalNote(c.root, loadAll(c.root), input));
  return { ...r, ...helperFor(c, r, body) };
}

export function sortJournalRoute(c: Ctx, raw: string, bits: SortBit[], more: boolean) {
  const path = safeNotePath(raw, true);
  for (const b of bits) existingNote(c.root, b.into);
  const r = afterWrite(c.root, () => asUserError(() => sortJournal(c.root, loadAll(c.root), path, bits, more)));
  return { into: r.into[0], filed: r.into, kept: r.kept };
}

export function waitingItems(notes: Note[]): UnsortedItem[] {
  return waitingJournals(notes).map((n) => ({ path: n.path, created: str(n.meta.date), text: n.body.trim(), kind: "journal", title: titleOf(n) }));
}
