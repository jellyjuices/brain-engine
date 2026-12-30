import { DotsThreeIcon } from "@phosphor-icons/react";
import { NoteIntro } from "@/components/facts/note-intro.tsx";
import { IconButton } from "@/components/icon-button/icon-button.tsx";
import { Markdown } from "@/components/markdown/markdown.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { deleteAction } from "@/components/todo-row/todo-row-actions.tsx";
import { TodoRow } from "@/components/todo-row/todo-row.tsx";
import { copy } from "@/content/index.ts";
import { filedLinesIn, type FiledLine } from "@/lib/notes/filed-line.ts";
import type { ListItem } from "@/lib/notes/markdown.ts";
import { niceDate, type StoredNote } from "@/lib/notes/model.ts";
import { MOVE_LINE_WORDS } from "./move-note-line-words.ts";

export interface MoveLinePageProps {
  note: StoredNote;
  onBack?: () => void;
  onOpenLine: (line: FiledLine) => void;
  onDeleteLine: (line: FiledLine) => void;
}

export function MoveLinePage({ note, onBack, onOpenLine, onDeleteLine }: MoveLinePageProps) {
  const filed = filedLinesIn(note.body);

  function filedOf(item: ListItem) {
    return filed.get(`- ${item.text}`);
  }

  function row(item: ListItem) {
    const line = filedOf(item);
    if (!line) return null;
    return (
      <TodoRow
        title={line.text}
        linksFrom={note.path}
        tag={niceDate(line.date)}
        actions={[deleteAction(() => onDeleteLine(line))]}
        onOpen={() => onOpenLine(line)}
        onMenu={() => onOpenLine(line)}
      />
    );
  }

  return (
    <>
      <PageHeader
        onBack={onBack}
        action={
          <IconButton
            icon={DotsThreeIcon}
            label={copy.notes.options}
            onClick={() => toast(MOVE_LINE_WORDS.options)}
          />
        }
      />
      <NoteIntro note={note} notes={[]} />
      <Markdown
        src={note.body}
        path={note.path}
        renderTodo={row}
        isRow={(item) => filedOf(item) !== undefined}
      />
    </>
  );
}
