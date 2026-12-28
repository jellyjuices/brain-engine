import styles from "./brain.module.css";
import { PlusIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { TimelineIllustration } from "@/components/illustration/timeline-illustration.tsx";
import { TimelineLink } from "@/components/timeline-link/timeline-link.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { useNotesState } from "@/hooks/use-notes-state.ts";
import { NotesEmptyState } from "@/components/empty-state/notes-empty-state.tsx";
import { folderRows } from "@/lib/notes/folders.ts";
import { noteHref } from "@/lib/notes/model.ts";
import { copy } from "@/content/index.ts";
import { folderLook } from "@/lib/notes/kinds.ts";
import { ADD_IN, type Folder } from "./folders.ts";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { canDeleteNote, holdNote } from "@/lib/flows/notes/delete-note-flow.ts";
import { OpenCountChip } from "./open-count-chip.tsx";

export function FolderView({ folder }: { folder: Folder }) {
  const { notes, state, retry } = useNotesState();
  const rows = notes ? folderRows(notes, folder) : [];
  const isMe = folder === "me";
  const add = ADD_IN[folder];
  const addLabel = copy.notes.addIn[folder as keyof typeof copy.notes.addIn];
  function holdOf(path: string) {
    const note = notes?.find((n) => n.path === path);
    return note && canDeleteNote(note) ? () => void holdNote(note) : undefined;
  }
  return (
    <>
      <PageHeader
        title={copy.notes.folders[folder]}
        fallback="/brain"
        action={
          add && (
            <Button variant="secondary" icon={PlusIcon} onClick={() => void add()}>
              {addLabel}
            </Button>
          )
        }
      />
      {state !== "ready" ? (
        <NotesEmptyState state={state} onRetry={retry} />
      ) : !rows.length ? (
        <EmptyState
          title={copy.notes.emptyFolder}
          illustration={isMe ? <TimelineIllustration /> : undefined}
        />
      ) : (
        <>
          {isMe && (
            <div className={styles.timeline}>
              <TimelineLink path={folder} sub={copy.ask.answersAbout} />
            </div>
          )}
          <List>
            {rows.map((n) => (
              <ListRow
                key={n.path}
                {...folderLook(folder)}
                href={noteHref(n.path)}
                title={n.title}
                sub={n.description}
                end={<OpenCountChip open={n.open} />}
                onLongPress={holdOf(n.path)}
                chevron
              />
            ))}
          </List>
        </>
      )}
    </>
  );
}
