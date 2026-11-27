import area from "@/components/field/text-area.module.css";
import noteStyles from "@/screens/note/note.module.css";
import styles from "./one-editor.module.css";
import {
  AtIcon,
  CalendarDotsIcon,
  CheckSquareIcon,
  HashIcon,
  ListBulletsIcon,
  TextBIcon,
  TextItalicIcon,
} from "@phosphor-icons/react";
import clsx from "clsx";
import { useRef, useState, type KeyboardEvent } from "react";
import { keepFocus } from "@/components/add-panel/keep-focus.ts";
import { Chip } from "@/components/chip/chip.tsx";
import { MentionSuggestions } from "@/components/mention-suggestions/mention-suggestions.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { ToolbarButton } from "@/components/toolbar/toolbar-button.tsx";
import { Toolbar } from "@/components/toolbar/toolbar.tsx";
import { todoText } from "@/lib/notes/insert.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { pickDate } from "@/screens/note/insert-sheet.tsx";
import { copy } from "@/content/index.ts";
import { usePageText } from "./use-page-text.ts";

export interface PageSaved {
  text: string;
  names: string[];
  tags: string[];
}

export function PageEditor({
  note,
  seed,
  names,
  onLeave,
}: {
  note: StoredNote;
  seed: string;
  names: string[];
  onLeave: (saved: PageSaved) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [tags, setTags] = useState(note.tags);
  const words = usePageText({ box, from: note.path, seed, names, tags, setTags });
  const { mentions } = words;

  function leave() {
    onLeave({ ...words.saved(), tags });
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && !e.nativeEvent.isComposing) {
      e.preventDefault();
      leave();
      return;
    }
    words.events.onKeyDown(e);
    if (e.key === "Escape" && !e.defaultPrevented) leave();
  }

  return (
    <>
      <PageHeader title={note.title} kicker={copy.common.edit} onBack={leave} />
      <div
        ref={box}
        className={clsx(area.textArea, styles.pageBox)}
        role="textbox"
        tabIndex={0}
        aria-multiline="true"
        aria-label={copy.notes.editNote}
        data-placeholder={copy.notes.mentionHint}
        contentEditable="plaintext-only"
        suppressContentEditableWarning
        spellCheck
        autoCapitalize="sentences"
        {...words.events}
        onKeyUp={words.events.onSelect}
        onKeyDown={onKeyDown}
      />
      {mentions.kind && mentions.suggestions.length > 0 && (
        <MentionSuggestions
          kind={mentions.kind}
          suggestions={mentions.suggestions}
          onPick={mentions.pick}
        />
      )}
      <div className={styles.tools} onPointerDown={keepFocus} onMouseDown={keepFocus}>
        <Toolbar
          label={copy.add.format}
          meta={
            tags.length > 0 && (
              <div className={noteStyles.noteEditTags} aria-label={copy.notes.tagList}>
                {tags.map((t) => (
                  <Chip
                    key={t}
                    label={`#${t}`}
                    removeLabel={copy.common.remove(`#${t}`)}
                    onRemove={() => setTags(tags.filter((x) => x !== t))}
                  />
                ))}
              </div>
            )
          }
        >
          <ToolbarButton icon={TextBIcon} label={copy.add.bold} onClick={words.bold} />
          <ToolbarButton icon={TextItalicIcon} label={copy.add.italic} onClick={words.italic} />
          <ToolbarButton icon={ListBulletsIcon} label={copy.add.list} onClick={words.list} />
          <ToolbarButton icon={HashIcon} label={copy.common.tag} onClick={words.tag} />
          <ToolbarButton
            icon={CalendarDotsIcon}
            label={copy.notes.insertDate}
            onClick={() => words.insertFrom(pickDate)}
          />
          <ToolbarButton icon={AtIcon} label={copy.add.mention} onClick={words.link} />
          <ToolbarButton
            icon={CheckSquareIcon}
            label={copy.notes.insertTodo}
            onClick={() => words.insert(todoText())}
          />
        </Toolbar>
      </div>
    </>
  );
}
