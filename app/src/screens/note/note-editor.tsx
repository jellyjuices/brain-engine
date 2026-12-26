import { useEffect, useRef, useState, type ReactNode } from "react";
import { CheckSquareIcon } from "@phosphor-icons/react";
import { AddInput } from "@/components/add-input/add-input.tsx";
import { Button } from "@/components/button/button.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { AddToolbar } from "@/components/add-panel/add-toolbar.tsx";
import { toolPressed } from "@/components/add-panel/tool-pressed.ts";
import { useCaretAboveBar } from "@/components/live-input/use-caret-above-bar.ts";
import { useLiveText } from "@/components/live-input/use-live-text.ts";
import { MentionDrawer } from "@/components/mention-suggestions/mention-drawer.tsx";
import { ToolbarButton } from "@/components/toolbar/toolbar-button.tsx";
import { useEscape } from "@/hooks/use-escape.ts";
import { todoText } from "@/lib/notes/insert.ts";
import { linksAsNames, namesAsLinks } from "@/lib/notes/link-names.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { pickDate } from "@/components/calendar/pick-date.tsx";
import { pickInText } from "@/lib/notes/pick-link.ts";
import { useNoteSave, type EditDraft } from "./use-note-save.ts";
import { copy } from "@/content/index.ts";
import styles from "./note.module.css";

interface NoteEditorProps {
  note: StoredNote;
  notes: StoredNote[];
  draft: EditDraft | null;
  onClose: () => void;
  children?: ReactNode;
}

export function NoteEditor({ note, notes, draft, onClose, children }: NoteEditorProps) {
  const box = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  useCaretAboveBar(bar);
  const save = useNoteSave(note, draft);
  const [seed] = useState(() => linksAsNames(save.first, note.path, notes));
  const words = useLiveText({
    box,
    from: note.path,
    blocks: "note",
    initial: seed.text,
    names: seed.names,
    inlineTags: true,
    pick: pickInText,
    kinds: null,
    onChange: (markdown) => save.update(namesAsLinks(markdown, note.path, words.names(), notes)),
    onSubmit: onClose,
  });
  const { mentions } = words;
  useEscape(true, onClose);

  useEffect(() => {
    requestAnimationFrame(() => box.current?.focus());
  }, []);

  return (
    <>
      <PageHeader
        kicker={copy.notes.saveState[save.state]}
        onBack={onClose}
        action={
          <Button size="sm" onClick={onClose}>
            {copy.common.done}
          </Button>
        }
      />
      {children}
      <div className={styles.editBody}>
        <AddInput
          ref={box}
          variant="secondary"
          words={{ label: copy.notes.editNote, hint: copy.notes.mentionHint }}
          {...words.events}
        />
      </div>
      <div ref={bar} className={styles.editTools}>
        <AddToolbar
          variant="secondary"
          actions={{ ...words, date: () => words.insertFrom(pickDate) }}
          pressed={toolPressed(words)}
          drawer={<MentionDrawer mentions={mentions} />}
          end={
            <ToolbarButton
              icon={CheckSquareIcon}
              label={copy.notes.insertTodo}
              onClick={() => words.insert(todoText())}
            />
          }
        />
      </div>
    </>
  );
}
