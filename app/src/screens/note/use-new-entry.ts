import { useRef, useState } from "react";
import { useDraft } from "@/hooks/use-draft.ts";
import { blankEntry, ENTRY_DRAFT, type NewEntry } from "@/lib/flows/notes/new-entry-flow.ts";

export function useNewEntry(start: NewEntry, onSend: (entry: NewEntry) => void) {
  const [entry, setEntry] = useState(start);
  const current = useRef(start);
  const saver = useDraft<NewEntry>(ENTRY_DRAFT, () => leave());

  function keep(changed: Partial<NewEntry>) {
    current.current = { ...current.current, ...changed };
    saver.keep(current.current);
  }

  function change(changed: Partial<NewEntry>) {
    keep(changed);
    setEntry(current.current);
  }

  function addText(added: string) {
    const { text } = current.current;
    return text.trim() ? `${text}\n\n${added}` : added;
  }

  function leave() {
    const typed = current.current;
    if (!typed.text.trim()) return;
    current.current = blankEntry();
    saver.drop();
    onSend(typed);
  }

  return { entry, keep, change, addText };
}
