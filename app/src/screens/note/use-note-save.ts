import { useRef, useState } from "react";
import { useDraft } from "@/hooks/use-draft.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { tagsInText } from "@/lib/notes/tags-in-text.ts";
import {
  finishNoteEdit,
  sendNoteEdit,
  type EditContent,
  type EditSession,
} from "@/lib/flows/notes/note-edit-flow.ts";

export interface EditDraft extends EditContent {
  base: string;
}

export const SEND_MS = 3000;

function same(a: EditContent, b: EditContent) {
  return a.text === b.text && a.tags.join("\n") === b.tags.join("\n");
}

type SaveState = "open" | "saving" | "kept" | "sent";

export function useNoteSave(note: StoredNote, draft: EditDraft | null) {
  const [opened] = useState(() => tagsInText(note));
  const [first] = useState(() =>
    draft ? tagsInText({ ...note, body: draft.text, tags: draft.tags }) : opened,
  );
  const [state, setState] = useState<SaveState>(draft ? "kept" : "open");
  const current = useRef<EditContent>(first);
  const sent = useRef<EditContent>(opened);
  const session = useRef<EditSession>({
    start: { text: note.body, tags: note.tags },
    base: draft?.base ?? note.hash,
    reached: false,
  });
  const timer = useRef<number | undefined>(undefined);
  const queue = useRef(Promise.resolve());

  function update(text: string) {
    const next = { text, tags: first.tags };
    current.current = next;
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

  return { first: first.text, state, update };
}
