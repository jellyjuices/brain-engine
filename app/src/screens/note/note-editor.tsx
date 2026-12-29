import { useEffect, useRef } from "react";
import { useNoteText } from "@/components/live-input/use-note-text.ts";
import { useEscape } from "@/hooks/use-escape.ts";
import { canRename } from "@/lib/flows/notes/note-edit-flow.ts";
import type { EditField } from "@/lib/notes/edit-draft.ts";
import { isSpoken, pageFields, pageHint, pageKind } from "@/lib/notes/edit-page.ts";
import { str } from "@/lib/notes/facts.ts";
import { linkChoices } from "@/lib/notes/link-choices.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { introNames } from "@/lib/notes/note-intro.ts";
import { editProperty } from "@/lib/notes/properties.ts";
import { relatedOf, withRelated } from "@/lib/notes/related.ts";
import { EditPage } from "./edit-page.tsx";
import { pickLinked, pickPastDay } from "./pick-field.tsx";
import { useNoteSave, type KeptNote } from "./use-note-save.ts";

interface NoteEditorProps {
  note: StoredNote;
  notes: StoredNote[];
  draft: KeptNote | null;
  onClose: () => void;
}

export function NoteEditor({ note, notes, draft, onClose }: NoteEditorProps) {
  const { path } = note;
  const showText = useRef<(body: string) => void>(() => undefined);
  const save = useNoteSave(note, draft, showText);
  const text = useNoteText({
    initial: save.first,
    from: path,
    notes,
    onText: (words) => save.change({ text: words }),
    onSubmit: onClose,
  });
  const { box } = text;
  const { content } = save;
  const day = content.date ?? str(note.meta.date).slice(0, 10);
  const values = {
    when: day || undefined,
    link: relatedOf({ path, body: content.text }, notes),
  };
  useEscape(true, onClose);

  useEffect(() => {
    showText.current = text.replace;
  });

  useEffect(() => {
    requestAnimationFrame(() => box.current?.focus());
  }, [box]);

  async function openField(id: EditField) {
    if (id === "when") {
      const date = await pickPastDay(values.when);
      if (date && date !== values.when) save.change({ date });
      return;
    }
    const linked = await pickLinked(linkChoices(notes, path));
    if (!linked || linked.path === values.link?.path) return;
    text.replace(withRelated({ path, body: content.text }, linked));
    save.change({ related: linked.path });
  }

  return (
    <EditPage
      kind={pageKind(note)}
      saveState={save.state}
      title={content.title ?? introNames(note).title}
      onRename={canRename(note) ? (title) => save.change({ title }) : undefined}
      onClose={onClose}
      properties={pageFields(note).map((id) => editProperty(id, values))}
      onOpen={(id) => void openField(id)}
      recording={isSpoken(note) ? path : undefined}
      text={text}
      hint={pageHint(note)}
    />
  );
}
