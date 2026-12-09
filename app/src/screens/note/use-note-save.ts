import { useRef, useState } from "react";
import { useDraft } from "@/hooks/use-draft.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import {
  finishNoteEdit,
  sendNoteEdit,
  type EditContent,
  type EditSession,
} from "@/flows/note-edit-flow.ts";

export interface EditDraft extends EditContent {
  base: string;
}

export const SEND_MS = 3000;

function same(a: EditContent, b: EditContent) {
  return a.text === b.text && a.tags.join("\n") === b.tags.join("\n");
}

export type SaveState = "open" | "saving" | "kept" | "sent";

export function useNoteSave(note: StoredNote, draft: EditDraft | null) {
  const [tags, setTags] = useState(draft?.tags ?? note.tags);
  const [state, setState] = useState<SaveState>(draft ? "kept" : "open");
  const current = useRef<EditContent>({ text: draft?.text ?? note.body, tags });
  const sent = useRef<EditContent>({ text: note.body, tags: note.tags });
  const session = useRef<EditSession>({
    start: { text: note.body, tags: note.tags },
    base: draft?.base ?? note.hash,
    reached: false,
  });
  const timer = useRef<number | undefined>(undefined);
  const queue = useRef(Promise.resolve());

  function update(change: Partial<EditContent>) {
    const next = { ...current.current, ...change };
    current.current = next;
    setTags(next.tags);
    setState("saving");
    saver.keep({ ...next, base: session.current.base }, () => {
      if (current.current === next) setState("kept");
    });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void send(), SEND_MS);
  }

  async function sendNow() {
    const next = current.current;
    const before = sent.current;
    if (same(next, before)) return;
    sent.current = next;
    const result = await sendNoteEdit(note.path, next, session.current);
    if (result === "failed") {
      sent.current = before;
      return;
    }
    if (current.current !== next) return;
    saver.drop();
    setState(result);
  }

  function send() {
    queue.current = queue.current.then(sendNow);
    return queue.current;
  }

  async function leave() {
    window.clearTimeout(timer.current);
    await send();
    await finishNoteEdit(note, session.current);
  }

  const saver = useDraft<EditDraft>(note.path, () => void leave());

  return { tags, state, update };
}
