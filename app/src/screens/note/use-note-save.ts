import { useRef, useState, type RefObject } from "react";
import { useDraft } from "@/hooks/use-draft.ts";
import { str } from "@/lib/notes/facts.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { withRelatedOf } from "@/lib/notes/related.ts";
import { tagsInText } from "@/lib/notes/tags-in-text.ts";
import {
  finishNoteEdit,
  sendNoteEdit,
  type EditContent,
  type EditSession,
} from "@/lib/flows/notes/note-edit-flow.ts";

export interface KeptNote extends EditContent {
  base: string;
}

export const SEND_MS = 3000;

function same(a: EditContent, b: EditContent) {
  const isTagged = a.tags.join("\n") === b.tags.join("\n");
  const isNamed = a.title === b.title && a.date === b.date;
  return a.text === b.text && isTagged && isNamed && a.related === b.related;
}

function firstOf(note: StoredNote, { base: _, ...draft }: KeptNote): EditContent {
  return { ...draft, ...tagsInText({ ...note, body: draft.text, tags: draft.tags }) };
}

function sessionOf(note: StoredNote, draft: KeptNote | null): EditSession {
  const date = str(note.meta.date).slice(0, 10) || undefined;
  return {
    start: { text: note.body, tags: note.tags, title: note.title, date },
    base: draft?.base ?? note.hash,
    reached: false,
  };
}

type SaveState = "open" | "saving" | "kept" | "sent";

export function useNoteSave(
  note: StoredNote,
  draft: KeptNote | null,
  showText: RefObject<(text: string) => void>,
) {
  const [opened] = useState<EditContent>(() => tagsInText(note));
  const [first] = useState(() => (draft ? firstOf(note, draft) : opened));
  const [content, setContent] = useState(first);
  const [state, setState] = useState<SaveState>(draft ? "kept" : "open");
  const [session] = useState(() => sessionOf(note, draft));
  const current = useRef(first);
  const sent = useRef(opened);
  const timer = useRef<number | undefined>(undefined);
  const queue = useRef(Promise.resolve());

  function change(changed: Partial<EditContent>) {
    const next = { ...current.current, ...changed };
    current.current = next;
    setContent(next);
    setState("saving");
    saver.keep({ ...next, base: session.base }, () => {
      if (current.current === next) setState("kept");
    });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void send(), SEND_MS);
  }

  function dropLink(before: EditContent) {
    const body = current.current.text;
    const was = { path: note.path, body: before.text };
    const text = withRelatedOf({ path: note.path, body }, was);
    current.current = { ...current.current, text, related: undefined };
    showText.current(text);
  }

  function keepSent(next: EditContent, result: SaveState) {
    const isLatest = current.current === next;
    sent.current = { ...next, related: undefined };
    if (current.current.related === next.related)
      current.current = { ...current.current, related: undefined };
    if (!isLatest) return;
    saver.drop();
    setState(result);
  }

  async function sendNow(): Promise<void> {
    const next = current.current;
    if (same(next, sent.current)) return;
    const result = await sendNoteEdit(note.path, next, session);
    if (result === "linkGone") {
      dropLink(sent.current);
      return sendNow();
    }
    if (result !== "failed") keepSent(next, result);
  }

  function send() {
    queue.current = queue.current.then(sendNow);
    return queue.current;
  }

  async function leave() {
    window.clearTimeout(timer.current);
    await send();
    await finishNoteEdit(note, session);
  }

  const saver = useDraft<KeptNote>(note.path, () => void leave());

  return { first: first.text, content, state, change };
}
