import { DotsThreeIcon } from "@/components/icons/phosphor/index.ts";
import { Button } from "@/components/button/button.tsx";
import { IconButton } from "@/components/icon-button/icon-button.tsx";
import { Markdown } from "@/components/markdown/markdown.tsx";
import { NoteLock } from "@/components/note-lock/note-lock.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { copy } from "@/content/index.ts";
import { openEditor } from "@/lib/flows/notes/edit-flow.ts";
import { openNoteOptions } from "@/lib/flows/notes/note-tags-flow.ts";
import { useNotes } from "@/hooks/use-notes.ts";
import { longDate, type StoredNote } from "@/lib/notes/model.ts";
import type { ViewTodo } from "@/lib/notes/todo-views.ts";

function DatedActions({ note }: { note: StoredNote }) {
  return (
    <>
      <Button size="sm" variant="outlined" onClick={() => void openEditor(note.path)}>
        {copy.common.edit}
      </Button>
      <IconButton
        icon={DotsThreeIcon}
        label={copy.notes.options}
        onClick={() => void openNoteOptions(note)}
      />
    </>
  );
}

function dayWords({ kind, due }: ViewTodo): string | undefined {
  if (!due) return undefined;
  return kind === "event" ? longDate(due) : copy.todos.decideBy(longDate(due));
}

export interface OpenDatedProps {
  todo: ViewTodo;
  onBack?: () => void;
}

export function OpenDated(props: OpenDatedProps) {
  return (
    <NoteLock path={props.todo.path} onBack={props.onBack}>
      <OpenDatedNote {...props} />
    </NoteLock>
  );
}

function OpenDatedNote({ todo, onBack }: OpenDatedProps) {
  const note = useNotes()?.find((one) => one.path === todo.path);
  return (
    <>
      <PageHeader
        title={note?.title ?? todo.noteTitle}
        sub={dayWords(todo)}
        onBack={onBack}
        action={note && <DatedActions note={note} />}
      />
      {note && <Markdown src={note.body} path={note.path} />}
    </>
  );
}
