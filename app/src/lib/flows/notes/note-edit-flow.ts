import { toast } from "@/components/toast/toast-store.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { getNote, putNotes } from "@/lib/storage/store.ts";
import { getConflict } from "@/lib/sync/conflict.ts";
import { has } from "@/lib/sync/outbox.ts";
import { queuedText } from "@/lib/sync/queued-text.ts";
import { queueEdit } from "@/lib/sync/edit-send.ts";
import { quietSave, saveFlow } from "@/lib/flows/save/save-flow.ts";
import { undoSaved } from "@/lib/flows/save/undo-flow.ts";
import { copy } from "@/content/index.ts";

export interface EditContent {
  text: string;
  tags: string[];
}

export interface EditSession {
  start: EditContent;
  base: string;
  lastId?: string;
  reached: boolean;
}

async function showLocally(path: string, content: EditContent) {
  const fresh = await getNote(path);
  if (fresh) await putNotes([{ ...fresh, body: content.text, tags: content.tags }]);
  return fresh;
}

export async function sendNoteEdit(path: string, next: EditContent, session: EditSession) {
  await showLocally(path, next);
  const result = await quietSave(() => queueEdit(path, next.text, session.base, next.tags));
  if (result.state === "failed") return result.state;
  session.lastId = result.item.id;
  if (result.state === "sent") {
    session.reached = true;
    session.base = (await getNote(path))?.hash ?? session.base;
  }
  return result.state;
}

async function revertNoteEdit(path: string, session: EditSession) {
  if (!session.reached && session.lastId) {
    if (await undoSaved(session.lastId)) await showLocally(path, session.start);
    return;
  }
  await saveFlow(
    async () => {
      const fresh = await showLocally(path, session.start);
      return queueEdit(path, session.start.text, fresh?.hash ?? session.base, session.start.tags);
    },
    { message: copy.toast.undone, undo: false },
  );
}

export function canRename(note: StoredNote) {
  return note.type !== "Capture" && !note.meta.full_name;
}

export async function renameNote(note: StoredNote, title: string) {
  const before = (await getNote(note.path)) ?? note;
  return saveFlow(
    async () => {
      await putNotes([{ ...before, title }]);
      return queueEdit(note.path, before.body, before.hash, before.tags, title);
    },
    copy.notes.renamed(title),
    false,
    () => putNotes([before]),
  );
}

export async function finishNoteEdit(note: StoredNote, session: EditSession) {
  if (!session.lastId) return;
  if (await getConflict(note.path)) return toast(copy.toast.conflict);
  const waiting = await has(session.lastId);
  const undo = { label: copy.common.undo, onClick: () => void revertNoteEdit(note.path, session) };
  toast(waiting ? queuedText() : copy.toast.savedTo(note.title), {
    ...(waiting && { tone: "offline" as const, ms: 5000 }),
    actions: [undo],
  });
}
