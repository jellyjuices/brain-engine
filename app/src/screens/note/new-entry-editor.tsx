import { FileTextIcon } from "@/components/icons/phosphor/index.ts";
import { useRef } from "react";
import { FilePicker } from "@/components/file-picker/file-picker.tsx";
import { useNoteText } from "@/components/live-input/use-note-text.ts";
import { SyncStatus } from "@/components/sync-status/sync-status.tsx";
import { ToolbarButton } from "@/components/toolbar/toolbar-button.tsx";
import { copy } from "@/content/index.ts";
import { useEscape } from "@/hooks/use-escape.ts";
import { readTextFile } from "@/lib/flows/add/create-flow.ts";
import type { NewEntry } from "@/lib/flows/notes/new-entry-flow.ts";
import type { EditField } from "@/lib/notes/edit-draft.ts";
import { linkChoices, linkTo } from "@/lib/notes/link-choices.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { editProperty } from "@/lib/notes/properties.ts";
import { EditPage } from "./edit-page.tsx";
import { pickLinked, pickPastDay } from "./pick-field.tsx";
import { useNewEntry } from "./use-new-entry.ts";

const NEW_PATH = "journal/new.md";
const FIELDS: EditField[] = ["when", "link"];

interface NewEntryEditorProps {
  start: NewEntry;
  notes: StoredNote[];
  onSend: (entry: NewEntry) => void;
  onClose: () => void;
}

export function NewEntryEditor({ start, notes, onSend, onClose }: NewEntryEditorProps) {
  const { entry, keep, change, addText } = useNewEntry(start, onSend);
  const picker = useRef<HTMLInputElement>(null);
  const text = useNoteText({
    initial: start.text,
    from: NEW_PATH,
    notes,
    onText: (words) => change({ text: words }),
    onSubmit: onClose,
  });
  const values = { when: entry.date, link: entry.about ?? undefined };
  useEscape(true, onClose);

  async function openField(id: EditField) {
    if (id === "when") {
      const date = await pickPastDay(entry.date);
      if (date) change({ date });
      return;
    }
    const linked = await pickLinked(linkChoices(notes, NEW_PATH));
    if (linked) change({ about: linkTo(linked) });
  }

  async function addFile(file: File) {
    const words = await readTextFile(file);
    if (words) text.replace(addText(words));
  }

  return (
    <EditPage
      kind={copy.add.journal}
      saveState="open"
      title={entry.title}
      titleHint={copy.add.writeTitle}
      onTitleInput={(title) => keep({ title })}
      onRename={(title) => change({ title })}
      onClose={onClose}
      properties={FIELDS.map((id) => editProperty(id, values))}
      onOpen={(id) => void openField(id)}
      text={text}
      hint={copy.notes.writeDay}
      ownTool={
        <ToolbarButton
          icon={FileTextIcon}
          label={copy.add.resource}
          onClick={() => picker.current?.click()}
        />
      }
    >
      <SyncStatus writes />
      <FilePicker inputRef={picker} onFile={(file) => void addFile(file)} />
    </EditPage>
  );
}
