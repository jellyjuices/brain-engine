import { toast } from "@/components/toast/toast-store.ts";
import { editedNote } from "@/lib/notes/edited-note.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { getNote, putNotes } from "@/lib/storage/store.ts";
import { getConflict } from "@/lib/sync/conflict.ts";
import { has, remove } from "@/lib/sync/outbox.ts";
import { queuedText } from "@/lib/sync/queued-text.ts";
import { queueEdit, queueNoteSave } from "@/lib/sync/edit-send.ts";
import type { NoteFields } from "@/lib/sync/write-payloads.ts";
import { quietSave, saveFlow } from "@/lib/flows/save/save-flow.ts";
import { undoSaved } from "@/lib/flows/save/undo-flow.ts";
import { copy } from "@/content/index.ts";

export interface EditContent {
  text: string;
  tags: string[];
  title?: string;
  date?: string;
  related?: string;
}

export interface EditSession {
  start: EditContent;
  base: string;
  last?: EditContent;
  lastId?: string;
  reached: boolean;
}

export type NoteSaved = "sent" | "kept" | "failed" | "linkGone";

function fieldsOf({ text, ...fields }: EditContent): NoteFields {
  return { body: text, ...fields };
}

async function showLocally(path: string, content: EditContent) {
  const fresh = await getNote(path);
  if (fresh) await putNotes([editedNote(fresh, fieldsOf(content))]);
  return fresh;
}

export async function sendNoteEdit(
  path: string,
  next: EditContent,
  session: EditSession,
): Promise<NoteSaved> {
  await showLocally(path, next);
  const result = await quietSave(() => queueNoteSave(path, session.base, fieldsOf(next)));
  if (result.state === "failed") {
    if (!result.item || !next.related || (await getConflict(path))) return result.state;
    await remove(result.item.id);
    return "linkGone";
  }
  session.last = next;
  session.lastId = result.item.id;
  if (result.state === "sent") {
    session.reached = true;
    session.base = (await getNote(path))?.hash ?? session.base;
  }
  return result.state;
}

function startFields({ start, last }: EditSession): NoteFields {
  return {
    body: start.text,
    tags: start.tags,
    ...(last?.title !== undefined && { title: start.title }),
    ...(last?.date !== undefined && { date: start.date }),
  };
}

async function revertNoteEdit(path: string, session: EditSession) {
  if (!session.reached && session.lastId) {
    if (await undoSaved(session.lastId)) await showLocally(path, session.start);
    return;
  }
  await saveFlow(
    async () => {
      const fresh = await showLocally(path, session.start);
      return queueNoteSave(path, fresh?.hash ?? session.base, startFields(session));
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
  toast(waiting ? queuedText() : copy.toast.savedTo(session.last?.title ?? note.title), {
    ...(waiting && { tone: "offline" as const, ms: 5000 }),
    actions: [undo],
  });
}
