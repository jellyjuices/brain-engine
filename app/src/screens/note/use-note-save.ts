import { useRef, useState } from "react";
import { useDraft } from "@/hooks/use-draft.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { getNote, putNotes } from "@/lib/storage/store.ts";
import { getConflict } from "@/lib/sync/conflict.ts";
import { queueEdit } from "@/lib/sync/writes.ts";
import { saveFlow } from "@/flows/save-flow.ts";
import { copy } from "@/content/index.ts";

interface Content {
  text: string;
  tags: string[];
}

export interface EditDraft extends Content {
  base: string;
}

function same(a: Content, b: Content) {
  return a.text === b.text && a.tags.join("\n") === b.tags.join("\n");
}

export type SaveState = "open" | "saving" | "kept";

export function useNoteSave(note: StoredNote, draft: EditDraft | null) {
  const [tags, setTags] = useState(draft?.tags ?? note.tags);
  const [state, setState] = useState<SaveState>(draft ? "kept" : "open");
  const current = useRef<Content>({ text: draft?.text ?? note.body, tags });
  const sent = useRef<Content>({ text: note.body, tags: note.tags });
  const base = useRef(draft?.base ?? note.hash);

  function update(change: Partial<Content>) {
    const next = { ...current.current, ...change };
    current.current = next;
    setTags(next.tags);
    setState("saving");
    saver.keep({ ...next, base: base.current }, () => {
      if (current.current === next) setState("kept");
    });
  }

  async function send() {
    const next = current.current;
    saver.drop();
    if (same(next, sent.current)) return;
    sent.current = next;
    let before = note;
    const ok = await saveFlow(
      async () => {
        const fresh = (await getNote(note.path)) ?? note;
        before = fresh;
        await putNotes([{ ...fresh, body: next.text, tags: next.tags }]);
        return queueEdit(note.path, next.text, base.current, next.tags);
      },
      async () =>
        (await getConflict(note.path)) ? copy.toast.conflict : copy.toast.savedTo(note.title),
      false,
      async () => {
        await putNotes([before]);
        base.current = before.hash;
      },
    );
    if (ok) base.current = (await getNote(note.path))?.hash ?? base.current;
    else update(next);
  }

  const saver = useDraft<EditDraft>(note.path, () => void send());

  return { tags, state, update };
}
