import styles from "./note.module.css";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CheckSquareIcon } from "@phosphor-icons/react";
import { AddInput } from "@/components/add-input/add-input.tsx";
import { Button } from "@/components/button/button.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { AddToolbar } from "@/components/add-panel/add-toolbar.tsx";
import { toolPressed } from "@/components/add-panel/tool-pressed.ts";
import { Chip } from "@/components/chip/chip.tsx";
import { useLiveText } from "@/components/live-input/use-live-text.ts";
import { MentionSuggestions } from "@/components/mention-suggestions/mention-suggestions.tsx";
import { ToolbarButton } from "@/components/toolbar/toolbar-button.tsx";
import { useEscape } from "@/hooks/use-escape.ts";
import { todoText } from "@/lib/notes/insert.ts";
import { linksAsNames, namesAsLinks } from "@/lib/notes/link-names.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { pickDate } from "@/components/calendar/pick-date.tsx";
import { pickLink } from "@/lib/notes/pick-link.ts";
import { useNoteSave, type EditDraft } from "./use-note-save.ts";
import { copy } from "@/content/index.ts";

interface NoteEditorProps {
  note: StoredNote;
  notes: StoredNote[];
  draft: EditDraft | null;
  onClose: () => void;
  children?: ReactNode;
}

export function NoteEditor({ note, notes, draft, onClose, children }: NoteEditorProps) {
  const box = useRef<HTMLDivElement>(null);
  const [seed] = useState(() => linksAsNames(draft?.text ?? note.body, note.path, notes));
  const save = useNoteSave(note, draft);
  const words = useLiveText({
    box,
    from: note.path,
    blocks: "note",
    initial: seed.text,
    names: seed.names,
    tags: save.tags,
    setTags: (tags) => save.update({ tags }),
    pick: pickLink,
    kinds: null,
    onChange: (markdown) =>
      save.update({ text: namesAsLinks(markdown, note.path, words.names(), notes) }),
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
      <AddInput
        ref={box}
        variant="secondary"
        words={{ label: copy.notes.editNote, hint: copy.notes.mentionHint }}
        {...words.events}
      />
      <AddToolbar
        variant="secondary"
        actions={{ ...words, date: () => words.insertFrom(pickDate) }}
        pressed={toolPressed(words)}
        drawer={
          mentions.kind &&
          mentions.suggestions.length > 0 && (
            <MentionSuggestions
              kind={mentions.kind}
              suggestions={mentions.suggestions}
              onPick={mentions.pick}
            />
          )
        }
        details={
          save.tags.length > 0 && (
            <div className={styles.noteEditTags} aria-label={copy.notes.tagList}>
              {save.tags.map((t) => (
                <Chip
                  key={t}
                  label={`#${t}`}
                  removeLabel={copy.common.remove(`#${t}`)}
                  onRemove={() => save.update({ tags: save.tags.filter((x) => x !== t) })}
                />
              ))}
            </div>
          )
        }
        end={
          <ToolbarButton
            icon={CheckSquareIcon}
            label={copy.notes.insertTodo}
            onClick={() => words.insert(todoText())}
          />
        }
      />
    </>
  );
}
