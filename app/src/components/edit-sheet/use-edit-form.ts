import { useImperativeHandle, useState, type Ref } from "react";
import { flushSync } from "react-dom";
import { focusAtEnd } from "@/components/add-panel/focus-end.ts";
import { useNoteText } from "@/components/live-input/use-note-text.ts";
import type { AwayBy } from "@/components/sheet/sheet.tsx";
import type { EditDraft, EditField, EditValues } from "@/lib/notes/edit-draft.ts";
import type { Insertion } from "@/lib/notes/insert.ts";
import type { KindName } from "@/lib/notes/kinds.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { todoTitle } from "@/lib/notes/todo-title.ts";

export interface EditThing {
  shape: KindName;
  kindLabel: string;
  path: string;
  notes: StoredNote[];
  links: StoredNote[];
  fields: EditField[];
  hint?: string;
}

export interface EditFormHandle {
  leave: (by: AwayBy) => void;
}

export interface EditFormProps {
  ref: Ref<EditFormHandle>;
  thing: EditThing;
  start: EditDraft;
  onChange: (draft: EditDraft) => void;
  onSave: (draft: EditDraft) => void;
}

type EditStep =
  { id: "edit" } | { id: "day"; answer: (day: Insertion | null) => void } | { id: EditField };

const EDIT: EditStep = { id: "edit" };

export function useEditForm({ ref, thing, start, onChange, onSave }: EditFormProps) {
  const [draft, setDraft] = useState(start);
  const [step, setStep] = useState<EditStep>(EDIT);
  const [inTitle, setInTitle] = useState(false);
  const [needsName, setNeedsName] = useState(false);
  const shared = { from: thing.path, notes: thing.notes, askDate };
  const title = useNoteText({
    ...shared,
    initial: start.title,
    blocks: "none",
    onText: (words) => change({ title: words.replace(/\s*\n\s*/g, " ") }),
  });
  const text = useNoteText({
    ...shared,
    initial: start.text,
    onText: (words) => change({ text: words }),
  });
  const active = inTitle || thing.hint === undefined ? title : text;
  const name = todoTitle(draft.title);

  useImperativeHandle(ref, () => ({
    leave(by) {
      const { mentions } = active.words;
      const isPicking = step.id === "edit" && mentions.suggestions.length > 0;
      if (by === "escape" && isPicking) mentions.dismiss();
      else save();
    },
  }));

  function save() {
    if (name) return onSave(draft);
    flushSync(() => {
      setStep(EDIT);
      setNeedsName(true);
    });
    focusAtEnd(title.box.current);
  }

  function change(next: Partial<EditDraft>) {
    const now = { ...draft, ...next };
    setDraft(now);
    onChange(now);
  }

  function askDate() {
    return new Promise<Insertion | null>((answer) => setStep({ id: "day", answer }));
  }

  function showEdit() {
    setStep(EDIT);
  }

  function pickField(picked: EditValues) {
    change({ values: { ...draft.values, ...picked } });
    showEdit();
  }

  function leaveDay(day: Insertion | null) {
    showEdit();
    if ("answer" in step) step.answer(day);
  }

  return {
    draft,
    step,
    title,
    text,
    active,
    name,
    needsName: needsName && !name,
    setInTitle,
    save,
    showEdit,
    pickField,
    leaveDay,
    openField: (id: EditField) => setStep({ id }),
    next: () => (thing.hint === undefined ? save() : focusAtEnd(text.box.current)),
  };
}
